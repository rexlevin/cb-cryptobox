<script setup>
import { NIcon } from 'naive-ui';
import { Add, Close } from '@vicons/carbon';
import { useI18n } from 'vue-i18n';
import { useSessionStore } from '../stores/session';

const session = useSessionStore();
const { t } = useI18n();

function titleOf(tab, index) {
    return tab.title || t('tab.defaultTitle', { n: index + 1 });
}

function closeTab(tab) {
    session.closeTab(tab.id);
}
</script>

<template>
    <div class="tab-bar">
        <div class="tab-list">
            <div
                v-for="(tab, index) in session.tabs"
                :key="tab.id"
                class="tab-item"
                :class="{ active: tab.id === session.activeTabId }"
                @click="session.setActiveTab(tab.id)"
                @mousedown.middle.prevent="closeTab(tab)"
            >
                <span class="tab-title">{{ titleOf(tab, index) }}</span>
                <button class="tab-close" type="button" :title="t('tab.close')" @click.stop="closeTab(tab)">
                    <NIcon :component="Close" size="12" />
                </button>
            </div>
        </div>
        <button class="tab-new" type="button" :title="t('tab.new')" @click="session.addTab()">
            <NIcon :component="Add" size="14" />
        </button>
    </div>
</template>

<style scoped>
.tab-bar {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    flex: none;
    height: 34px;
    padding: 4px 6px 0 6px;
    background: var(--cb-tab-bg);
    border-bottom: 1px solid var(--cb-border);
}
.tab-list {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    flex: 1;
    min-width: 0;
    height: 100%;
    overflow-x: auto;
    overflow-y: hidden;
}
.tab-list::-webkit-scrollbar {
    height: 4px;
}
.tab-item {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    max-width: 200px;
    height: 29px;
    padding: 0 6px 0 12px;
    border: 1px solid var(--cb-border);
    border-bottom: none;
    border-radius: 4px 4px 0 0;
    color: var(--cb-text-secondary);
    font-size: 13px;
    cursor: default;
}
.tab-item:hover {
    background: rgba(128, 128, 128, 0.1);
    color: var(--cb-text);
}
.tab-item.active {
    background: var(--cb-bg);
    color: var(--cb-text);
    font-weight: 600;
}
.tab-item.active::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--cb-accent);
    border-radius: 4px 4px 0 0;
}
.tab-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.tab-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    padding: 0;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    opacity: 0;
    cursor: default;
}
.tab-item:hover .tab-close,
.tab-item.active .tab-close {
    opacity: 0.7;
}
.tab-close:hover {
    opacity: 1;
    background: rgba(128, 128, 128, 0.22);
}
.tab-new {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 26px;
    height: 26px;
    margin-bottom: 2px;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--cb-text-secondary);
    cursor: default;
}
.tab-new:hover {
    background: rgba(128, 128, 128, 0.16);
    color: var(--cb-text);
}
</style>
