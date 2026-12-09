<script setup>
import { NButton, NIcon } from 'naive-ui';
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
                <NButton
                    quaternary
                    circle
                    size="tiny"
                    class="tab-close"
                    :title="t('tab.close')"
                    @click.stop="closeTab(tab)"
                >
                    <template #icon><NIcon :component="Close" /></template>
                </NButton>
            </div>
        </div>
        <NButton quaternary circle size="small" :title="t('tab.new')" @click="session.addTab()">
            <template #icon><NIcon :component="Add" /></template>
        </NButton>
    </div>
</template>

<style scoped>
.tab-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    padding: 6px 10px 0;
    border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}
.tab-list {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    flex: 1;
    overflow-x: auto;
    overflow-y: hidden;
}
.tab-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 200px;
    padding: 6px 8px 6px 12px;
    border: 1px solid transparent;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    cursor: pointer;
    color: #777;
}
.tab-item.active {
    background: rgba(128, 128, 128, 0.12);
    border-color: rgba(128, 128, 128, 0.25);
    color: inherit;
}
.tab-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
}
.tab-close {
    opacity: 0.6;
}
.tab-close:hover {
    opacity: 1;
}
</style>
