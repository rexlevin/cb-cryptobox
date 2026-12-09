<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSessionStore } from '../stores/session';
import { useUiStore } from '../stores/ui';

const session = useSessionStore();
const ui = useUiStore();
const { t } = useI18n();

const stepCount = computed(() => (session.activeTab ? session.activeTab.steps.length : 0));
const errorCount = computed(() => {
    if (!session.activeTab) return 0;
    return session.activeTab.cells.filter((cell) => cell.error).length;
});
const byteCount = computed(() => {
    const tab = session.activeTab;
    if (!tab || tab.cells.length === 0) return 0;
    return tab.cells[tab.cells.length - 1].data.length;
});
const zoomPercent = computed(() => Math.round(ui.zoom * 100));
</script>

<template>
    <div class="status-bar">
        <span>{{ t('status.steps', { n: stepCount }) }}</span>
        <span>{{ t('pipeline.bytes', { n: byteCount }) }}</span>
        <span v-if="errorCount > 0" class="error">{{ t('status.errors', { n: errorCount }) }}</span>
        <span class="spacer" />
        <span>{{ t('status.zoom', { n: zoomPercent }) }}</span>
    </div>
</template>

<style scoped>
.status-bar {
    display: flex;
    align-items: center;
    gap: 14px;
    flex: none;
    padding: 5px 12px;
    border-top: 1px solid rgba(128, 128, 128, 0.2);
    font-size: 11px;
    color: #888;
}
.spacer {
    flex: 1;
}
.error {
    color: #d03050;
}
</style>
