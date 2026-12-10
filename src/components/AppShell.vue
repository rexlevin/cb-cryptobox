<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { NAlert, useMessage } from 'naive-ui';
import { useI18n } from 'vue-i18n';
import TabBar from './TabBar.vue';
import PipelineView from './PipelineView.vue';
import StatusBar from './StatusBar.vue';
import SettingsModal from './SettingsModal.vue';
import OpPicker from './OpPicker.vue';
import { useSessionStore } from '../stores/session';
import { useSettingsStore } from '../stores/settings';
import { useUiStore } from '../stores/ui';
import { formatByEncoding } from '../core/bytes';

const session = useSessionStore();
const settings = useSettingsStore();
const ui = useUiStore();
const message = useMessage();
const { t } = useI18n();
const coreMissing = ref(false);

function copyOutput() {
    const tab = session.activeTab;
    if (!tab || tab.cells.length === 0) return;
    const cell = tab.cells[tab.cells.length - 1];
    const text = formatByEncoding(cell.data, cell.display);
    window.api.clipboardWrite(text);
    message.success(t('common.copySuccess'));
}

function onSelectOp(payload) {
    session.addStep(payload.opId, payload.direction);
}

function handleAction(action) {
    if (action === 'newTab') {
        session.addTab();
    } else if (action === 'closeTab') {
        session.closeTab(session.activeTabId);
    } else if (action === 'nextTab') {
        session.activateNext(1);
    } else if (action === 'prevTab') {
        session.activateNext(-1);
    } else if (action === 'moveTabNext') {
        session.moveActiveTab(1);
    } else if (action === 'moveTabPrev') {
        session.moveActiveTab(-1);
    } else if (action === 'openOpPicker') {
        ui.opPickerOpen = true;
    } else if (action === 'openSettings') {
        ui.settingsOpen = true;
    } else if (action === 'recomputeAll') {
        session.recomputeAll();
    } else if (action === 'copyOutput') {
        copyOutput();
    }
}

function onWheel(event) {
    if (!event.ctrlKey) return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    const next = Math.min(2, Math.max(0.5, Math.round((ui.zoom + delta) * 10) / 10));
    ui.zoom = next;
    window.api.setZoom(next);
}

onMounted(async () => {
    await settings.load();
    coreMissing.value = !(await window.api.coreReady);
    window.api.closeReady();
    window.api.onRequestClose(async () => {
        await session.saveNow();
        await window.api.performClose();
    });
    window.api.onAction(handleAction);
    window.api.onZoom((zoom) => {
        ui.zoom = zoom;
    });
    ui.zoom = await window.api.getZoom();
    await session.restore();
    window.addEventListener('wheel', onWheel, { passive: false });
});

onUnmounted(() => {
    window.removeEventListener('wheel', onWheel);
});
</script>

<template>
    <div class="app-shell">
        <NAlert v-if="coreMissing" type="warning" :bordered="false" class="core-alert">
            {{ t('errors.coreMissing') }}
        </NAlert>
        <TabBar />
        <PipelineView />
        <StatusBar />
        <SettingsModal v-model:show="ui.settingsOpen" />
        <OpPicker v-model:show="ui.opPickerOpen" @select="onSelectOp" />
    </div>
</template>
