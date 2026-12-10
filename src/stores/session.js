import { defineStore } from 'pinia';
import { getOp, defaultParams, secretParamKeys } from '../core/ops/index.js';
import { computeSegments, recomputeTab, recomputeAll as recomputeAllPipeline } from '../core/pipeline.js';
import { runOp } from '../core/workerClient.js';
import { base64ToBytes, bytesToBase64, parseByEncoding, utf8Encode } from '../core/bytes.js';
import { useSettingsStore } from './settings';

const SESSION_VERSION = 1;
const MAX_PERSIST_CELL_BYTES = 512 * 1024;
const MAX_INPUT_BYTES = 1024 * 1024;

function newId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
        return globalThis.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function newCell() {
    return {
        data: new Uint8Array(0),
        display: 'utf8',
        error: null,
        stale: false,
        truncated: false
    };
}

function newTab() {
    return {
        id: newId(),
        title: '',
        cells: [newCell()],
        steps: [],
        anchors: {}
    };
}

export const useSessionStore = defineStore('session', {
    state: () => ({
        tabs: [],
        activeTabId: null,
        ready: false,
        revisions: {},
        recomputeTimers: {},
        saveTimer: null
    }),
    getters: {
        activeTab(state) {
            return state.tabs.find((tab) => tab.id === state.activeTabId) || null;
        }
    },
    actions: {
        addTab() {
            const tab = newTab();
            this.tabs.push(tab);
            this.activeTabId = tab.id;
            this.scheduleSave();
        },
        closeTab(id) {
            const index = this.tabs.findIndex((tab) => tab.id === id);
            if (index === -1) return;
            this.tabs.splice(index, 1);
            if (this.tabs.length === 0) {
                const tab = newTab();
                this.tabs.push(tab);
                this.activeTabId = tab.id;
            } else if (this.activeTabId === id) {
                this.activeTabId = this.tabs[Math.min(index, this.tabs.length - 1)].id;
            }
            this.scheduleSave();
        },
        setActiveTab(id) {
            if (!this.tabs.some((tab) => tab.id === id)) return;
            this.activeTabId = id;
            this.scheduleSave();
        },
        activateNext(delta) {
            if (this.tabs.length === 0) return;
            const index = this.tabs.findIndex((tab) => tab.id === this.activeTabId);
            const next = (index + delta + this.tabs.length) % this.tabs.length;
            this.activeTabId = this.tabs[next].id;
            this.scheduleSave();
        },
        moveActiveTab(delta) {
            const index = this.tabs.findIndex((tab) => tab.id === this.activeTabId);
            const target = index + delta;
            if (index === -1 || target < 0 || target >= this.tabs.length) return;
            const [tab] = this.tabs.splice(index, 1);
            this.tabs.splice(target, 0, tab);
            this.scheduleSave();
        },
        addStep(opId, direction) {
            const tab = this.activeTab;
            if (!tab) return;
            const op = getOp(opId);
            tab.steps.push({
                id: newId(),
                opId,
                direction: direction === 'inverse' ? 'inverse' : 'forward',
                enabled: true,
                params: defaultParams(op)
            });
            tab.cells.push(newCell());
            tab.anchors = {};
            this.runRecomputeAll(tab);
            this.scheduleSave();
        },
        removeStep(index) {
            const tab = this.activeTab;
            if (!tab || index < 0 || index >= tab.steps.length) return;
            tab.steps.splice(index, 1);
            tab.cells.splice(index + 1, 1);
            tab.anchors = {};
            this.runRecomputeAll(tab);
            this.scheduleSave();
        },
        moveStep(index, delta) {
            const tab = this.activeTab;
            if (!tab) return;
            const target = index + delta;
            if (target < 0 || target >= tab.steps.length) return;
            const [step] = tab.steps.splice(index, 1);
            tab.steps.splice(target, 0, step);
            const [cell] = tab.cells.splice(index + 1, 1);
            tab.cells.splice(target + 1, 0, cell);
            tab.anchors = {};
            this.runRecomputeAll(tab);
            this.scheduleSave();
        },
        toggleStep(index) {
            const tab = this.activeTab;
            if (!tab) return;
            const step = tab.steps[index];
            if (!step) return;
            step.enabled = !step.enabled;
            tab.anchors = {};
            this.runRecomputeAll(tab);
            this.scheduleSave();
        },
        updateStepParams(index, params) {
            const tab = this.activeTab;
            if (!tab) return;
            const step = tab.steps[index];
            if (!step) return;
            step.params = { ...params };
            const segments = computeSegments(tab.steps);
            const segment = segments.find((item) => index >= item.start && index <= item.end) || segments[0];
            const anchor = tab.anchors && Number.isInteger(tab.anchors[segment.start])
                ? tab.anchors[segment.start]
                : segment.start;
            this.recompute(tab, anchor);
            this.scheduleSave();
        },
        setCellText(index, text, display) {
            const tab = this.activeTab;
            if (!tab) return;
            const cell = tab.cells[index];
            if (!cell) return;
            let targetDisplay = display || cell.display;
            let bytes;
            try {
                bytes = parseByEncoding(text, targetDisplay);
            } catch (error) {
                const looksLikePlainText = targetDisplay === 'base64' && /[^A-Za-z0-9+/=_\-\s]/.test(String(text));
                if (looksLikePlainText) {
                    targetDisplay = 'utf8';
                    bytes = utf8Encode(String(text));
                } else {
                    cell.error = error.message;
                    return;
                }
            }
            if (bytes.length > MAX_INPUT_BYTES) {
                cell.error = 'errors.inputTooLarge';
                return;
            }
            cell.data = bytes;
            cell.display = targetDisplay;
            cell.error = null;
            cell.stale = false;
            cell.truncated = false;
            this.setAnchor(tab, index);
            this.queueRecompute(tab, index);
            this.scheduleSave();
        },
        setCellDisplay(index, display) {
            const tab = this.activeTab;
            if (!tab) return;
            const cell = tab.cells[index];
            if (!cell) return;
            if (display !== 'utf8' && display !== 'hex' && display !== 'base64') return;
            cell.display = display;
            this.scheduleSave();
        },
        setAnchor(tab, index) {
            const segments = computeSegments(tab.steps);
            const segment = segments.find((item) => index >= item.start && index <= item.end);
            if (segment) {
                tab.anchors = { ...(tab.anchors || {}), [segment.start]: index };
            }
        },
        clearRecomputeTimer(tabId) {
            const timer = this.recomputeTimers[tabId];
            if (timer) clearTimeout(timer);
            delete this.recomputeTimers[tabId];
        },
        queueRecompute(tab, anchorIndex) {
            this.clearRecomputeTimer(tab.id);
            this.recomputeTimers[tab.id] = setTimeout(() => {
                delete this.recomputeTimers[tab.id];
                this.recompute(tab, anchorIndex);
            }, 200);
        },
        recompute(tab, anchorIndex) {
            this.clearRecomputeTimer(tab.id);
            const revision = (this.revisions[tab.id] || 0) + 1;
            this.revisions[tab.id] = revision;
            recomputeTab(tab, anchorIndex, runOp).then((result) => {
                if (this.revisions[tab.id] !== revision) return;
                tab.cells = result.cells;
                tab.anchors = result.anchors;
                this.scheduleSave();
            }).catch((error) => {
                console.error('[cb-cryptobox] 重算失败: %o', error);
            });
        },
        runRecomputeAll(tab) {
            this.clearRecomputeTimer(tab.id);
            const revision = (this.revisions[tab.id] || 0) + 1;
            this.revisions[tab.id] = revision;
            recomputeAllPipeline(tab, runOp).then((result) => {
                if (this.revisions[tab.id] !== revision) return;
                tab.cells = result.cells;
                tab.anchors = result.anchors;
                this.scheduleSave();
            }).catch((error) => {
                console.error('[cb-cryptobox] 从头重算失败: %o', error);
            });
        },
        recomputeAll() {
            if (this.activeTab) this.runRecomputeAll(this.activeTab);
        },
        scheduleSave() {
            if (!this.ready) return;
            if (this.saveTimer) clearTimeout(this.saveTimer);
            this.saveTimer = setTimeout(() => {
                this.saveTimer = null;
                this.saveNow();
            }, 500);
        },
        async saveNow() {
            if (!this.ready) return;
            if (this.saveTimer) {
                clearTimeout(this.saveTimer);
                this.saveTimer = null;
            }
            const settings = useSettingsStore();
            const payload = {
                version: SESSION_VERSION,
                activeTabId: this.activeTabId,
                tabs: this.tabs.map((tab) => ({
                    id: tab.id,
                    title: tab.title,
                    cells: tab.cells.map((cell) => {
                        const tooLarge = cell.data.length > MAX_PERSIST_CELL_BYTES;
                        return {
                            data: tooLarge ? '' : bytesToBase64(cell.data),
                            display: cell.display,
                            truncated: tooLarge
                        };
                    }),
                    steps: tab.steps.map((step) => {
                        const params = { ...step.params };
                        try {
                            if (!settings.saveSecrets) {
                                for (const key of secretParamKeys(getOp(step.opId))) params[key] = '';
                            }
                        } catch (error) {
                            console.error('[cb-cryptobox] 处理密钥参数失败: %o', error);
                        }
                        return {
                            id: step.id,
                            opId: step.opId,
                            direction: step.direction,
                            enabled: step.enabled,
                            params
                        };
                    }),
                    anchors: { ...(tab.anchors || {}) }
                }))
            };
            try {
                await window.api.storeSet('session', 'session', payload);
            } catch (error) {
                console.error('[cb-cryptobox] 保存会话失败: %o', error);
            }
        },
        async restore() {
            let payload = null;
            try {
                payload = await window.api.storeGet('session', 'session');
            } catch (error) {
                console.error('[cb-cryptobox] 读取会话失败: %o', error);
            }
            this.tabs = [];
            if (payload && payload.version === SESSION_VERSION && Array.isArray(payload.tabs)) {
                for (const savedTab of payload.tabs) {
                    const tab = this.deserializeTab(savedTab);
                    if (tab) this.tabs.push(tab);
                }
            }
            if (this.tabs.length === 0) this.tabs.push(newTab());
            const active = this.tabs.find((tab) => tab.id === payload?.activeTabId);
            this.activeTabId = active ? active.id : this.tabs[0].id;
            this.ready = true;
        },
        deserializeTab(saved) {
            if (!saved || typeof saved.id !== 'string' || !Array.isArray(saved.cells) || !Array.isArray(saved.steps)) {
                return null;
            }
            const cells = saved.cells.map((cell) => {
                let data = new Uint8Array(0);
                if (typeof cell.data === 'string' && cell.data.length > 0) {
                    try {
                        data = base64ToBytes(cell.data);
                    } catch (error) {
                        data = new Uint8Array(0);
                    }
                }
                return {
                    data,
                    display: cell.display === 'hex' || cell.display === 'base64' ? cell.display : 'utf8',
                    error: null,
                    stale: false,
                    truncated: Boolean(cell.truncated)
                };
            });
            const steps = [];
            for (const step of saved.steps) {
                try {
                    const op = getOp(step.opId);
                    steps.push({
                        id: typeof step.id === 'string' ? step.id : newId(),
                        opId: step.opId,
                        direction: step.direction === 'inverse' ? 'inverse' : 'forward',
                        enabled: step.enabled !== false,
                        params: {
                            ...defaultParams(op),
                            ...(step.params && typeof step.params === 'object' ? step.params : {})
                        }
                    });
                } catch (error) {
                    return null;
                }
            }
            while (cells.length < steps.length + 1) cells.push(newCell());
            cells.length = steps.length + 1;
            return {
                id: saved.id,
                title: typeof saved.title === 'string' ? saved.title : '',
                cells,
                steps,
                anchors: {}
            };
        }
    }
});
