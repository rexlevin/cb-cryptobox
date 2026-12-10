<script setup>
import { NButton, NEmpty, NIcon } from 'naive-ui';
import { Add, Play } from '@vicons/carbon';
import { useI18n } from 'vue-i18n';
import { useSessionStore } from '../stores/session';
import { useUiStore } from '../stores/ui';
import CellEditor from './CellEditor.vue';
import StageCard from './StageCard.vue';

const session = useSessionStore();
const ui = useUiStore();
const { t } = useI18n();

function onEdit(payload) {
    session.setCellText(payload.index, payload.text, payload.display);
}

function onDisplay(payload) {
    session.setCellDisplay(payload.index, payload.display);
}
</script>

<template>
    <div class="pipeline-view">
        <div
            v-for="tab in session.tabs"
            :key="tab.id"
            v-show="tab.id === session.activeTabId"
            class="pipeline-scroll"
        >
            <CellEditor
                :cell="tab.cells[0]"
                :index="0"
                :label="t('pipeline.input')"
                @edit="onEdit"
                @display="onDisplay"
            />
            <div v-if="tab.steps.length === 0" class="pipeline-empty">
                <NEmpty :description="t('pipeline.empty')" />
            </div>
            <div v-for="(step, index) in tab.steps" :key="step.id" class="stage-wrap">
                <div class="stage-arrow">↓</div>
                <StageCard
                    :step="step"
                    :index="index"
                    :cell="tab.cells[index + 1]"
                    :total="tab.steps.length"
                    :is-last="index === tab.steps.length - 1"
                />
            </div>
            <div class="pipeline-actions">
                <NButton type="primary" @click="ui.opPickerOpen = true">
                    <template #icon><NIcon :component="Add" /></template>
                    {{ t('pipeline.addStep') }}
                </NButton>
                <NButton :disabled="tab.steps.length === 0" @click="session.recomputeAll()">
                    <template #icon><NIcon :component="Play" /></template>
                    {{ t('pipeline.recomputeAll') }}
                </NButton>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pipeline-view {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
}
.pipeline-scroll {
    flex: 1;
    min-height: 0;
    padding: 12px 16px 18px;
    overflow-y: auto;
}
.pipeline-empty {
    margin: 12px 0;
    padding: 16px 0;
    border: 1px dashed var(--cb-border-strong);
    border-radius: 4px;
}
.stage-wrap {
    margin-top: 6px;
}
.stage-arrow {
    height: 18px;
    line-height: 18px;
    text-align: center;
    color: var(--cb-text-tertiary);
    font-size: 12px;
}
.pipeline-actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--cb-border);
}
</style>
