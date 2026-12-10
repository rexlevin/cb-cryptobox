<script setup>
import { computed, ref } from 'vue';
import { NButton, NCollapseTransition, NIcon, NSwitch } from 'naive-ui';
import { ChevronDown, ChevronUp, TrashCan } from '@vicons/carbon';
import { useI18n } from 'vue-i18n';
import { getOp, localized } from '../core/ops/index.js';
import { useSessionStore } from '../stores/session';
import ParamForm from './ParamForm.vue';
import CellEditor from './CellEditor.vue';

const props = defineProps({
    step: { type: Object, required: true },
    index: { type: Number, required: true },
    cell: { type: Object, required: true },
    total: { type: Number, required: true },
    isLast: { type: Boolean, default: false }
});
const session = useSessionStore();
const { t, locale } = useI18n();
const expanded = ref(true);

const op = computed(() => getOp(props.step.opId));
const name = computed(() => {
    const names = props.step.direction === 'inverse' ? op.value.names.inverse : op.value.names.forward;
    return localized(names, locale.value);
});

function onEdit(payload) {
    session.setCellText(payload.index, payload.text, payload.display);
}

function onDisplay(payload) {
    session.setCellDisplay(payload.index, payload.display);
}
</script>

<template>
    <div class="stage-card" :class="{ disabled: !step.enabled }">
        <div class="stage-head">
            <span class="stage-index">{{ index + 1 }}</span>
            <span class="stage-name" @click="expanded = !expanded">{{ name }}</span>
            <span class="dir-badge" :class="{ inverse: step.direction === 'inverse' }">
                {{ step.direction === 'inverse' ? t('picker.inverse') : t('picker.forward') }}
            </span>
            <span class="spacer" />
            <NButton
                quaternary
                circle
                size="tiny"
                :title="t('pipeline.up')"
                :disabled="index === 0"
                @click="session.moveStep(index, -1)"
            >
                <template #icon><NIcon :component="ChevronUp" /></template>
            </NButton>
            <NButton
                quaternary
                circle
                size="tiny"
                :title="t('pipeline.down')"
                :disabled="index === total - 1"
                @click="session.moveStep(index, 1)"
            >
                <template #icon><NIcon :component="ChevronDown" /></template>
            </NButton>
            <NSwitch
                size="small"
                :value="step.enabled"
                @update:value="session.toggleStep(index)"
            />
            <NButton
                quaternary
                circle
                size="tiny"
                type="error"
                :title="t('pipeline.remove')"
                @click="session.removeStep(index)"
            >
                <template #icon><NIcon :component="TrashCan" /></template>
            </NButton>
        </div>
        <NCollapseTransition :show="expanded">
            <ParamForm
                :schema="op.params"
                :model-value="step.params"
                :locale="locale"
                @update:model-value="session.updateStepParams(index, $event)"
            />
        </NCollapseTransition>
        <CellEditor
            :cell="cell"
            :index="index + 1"
            :label="isLast ? t('pipeline.output') : name"
            :is-output="isLast"
            @edit="onEdit"
            @display="onDisplay"
        />
    </div>
</template>

<style scoped>
.stage-card {
    border: 1px solid var(--cb-border);
    border-radius: 4px;
    padding: 8px 10px;
    background: var(--cb-bg-elevated);
}
.stage-card.disabled .stage-head {
    opacity: 0.55;
}
.stage-head {
    display: flex;
    align-items: center;
    gap: 6px;
}
.stage-index {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 4px;
    background: var(--cb-accent);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
}
.stage-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--cb-text);
    cursor: pointer;
}
.dir-badge {
    padding: 0 5px;
    border-radius: 3px;
    font-size: 11px;
    line-height: 16px;
    background: rgba(24, 160, 88, 0.14);
    color: var(--cb-accent);
}
.dir-badge.inverse {
    background: rgba(208, 48, 80, 0.12);
    color: var(--cb-danger);
}
.spacer {
    flex: 1;
}
</style>
