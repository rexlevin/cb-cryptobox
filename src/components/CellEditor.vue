<script setup>
import { computed, ref, watch } from 'vue';
import { NButton, NIcon, NInput, NSelect, useMessage } from 'naive-ui';
import { Copy, Paste, Renew } from '@vicons/carbon';
import { useI18n } from 'vue-i18n';
import { formatByEncoding } from '../core/bytes';

const props = defineProps({
    cell: { type: Object, required: true },
    index: { type: Number, required: true },
    label: { type: String, required: true },
    isOutput: { type: Boolean, default: false }
});
const emit = defineEmits(['edit', 'display']);
const { t, te } = useI18n();
const message = useMessage();

const text = ref('');
const display = ref('utf8');
const focused = ref(false);

const displayOptions = [
    { label: 'UTF-8', value: 'utf8' },
    { label: 'Hex', value: 'hex' },
    { label: 'Base64', value: 'base64' }
];

const errorText = computed(() => {
    if (!props.cell.error) return '';
    return te(props.cell.error) ? t(props.cell.error) : props.cell.error;
});

watch(
    () => [props.cell.data, props.cell.display],
    () => {
        display.value = props.cell.display;
        if (focused.value) return;
        const next = formatByEncoding(props.cell.data, props.cell.display);
        if (next !== text.value) text.value = next;
    },
    { immediate: true }
);

function onInput(value) {
    text.value = value;
    emit('edit', { index: props.index, text: value, display: display.value });
}

function onBlur() {
    focused.value = false;
    text.value = formatByEncoding(props.cell.data, props.cell.display);
}

function onDisplayChange(value) {
    display.value = value;
    emit('display', { index: props.index, display: value });
    text.value = formatByEncoding(props.cell.data, value);
}

function copy() {
    window.api.clipboardWrite(text.value);
    message.success(t('common.copySuccess'));
}

function paste() {
    const value = window.api.clipboardRead();
    if (!value) {
        message.warning(t('common.pasteEmpty'));
        return;
    }
    onInput(value);
}

function clear() {
    onInput('');
}
</script>

<template>
    <div class="cell-editor" :class="{ output: isOutput, stale: cell.stale }">
        <div class="cell-head">
            <span class="cell-label">{{ label }}</span>
            <span v-if="cell.stale" class="badge stale">{{ t('pipeline.stale') }}</span>
            <span v-if="cell.truncated" class="badge warning">{{ t('pipeline.truncated') }}</span>
            <span class="spacer" />
            <NSelect
                size="tiny"
                :value="display"
                :options="displayOptions"
                :consistent-menu-width="false"
                style="width: 88px"
                @update:value="onDisplayChange"
            />
            <NButton quaternary size="tiny" :title="t('pipeline.copy')" @click="copy">
                <template #icon><NIcon :component="Copy" /></template>
            </NButton>
            <NButton quaternary size="tiny" :title="t('pipeline.paste')" @click="paste">
                <template #icon><NIcon :component="Paste" /></template>
            </NButton>
            <NButton quaternary size="tiny" :title="t('pipeline.clear')" @click="clear">
                <template #icon><NIcon :component="Renew" /></template>
            </NButton>
        </div>
        <NInput
            :value="text"
            type="textarea"
            :bordered="false"
            :autosize="{ minRows: 3, maxRows: 12 }"
            class="cell-text"
            @focus="focused = true"
            @blur="onBlur"
            @update:value="onInput"
        />
        <div class="cell-foot">
            <span>{{ t('pipeline.bytes', { n: cell.data.length }) }}</span>
            <span v-if="errorText" class="error">{{ errorText }}</span>
        </div>
    </div>
</template>

<style scoped>
.cell-editor {
    border: 1px solid var(--cb-border);
    border-radius: 4px;
    padding: 6px 8px;
    background: var(--cb-bg-input);
}
.cell-editor.output {
    background: var(--cb-bg-elevated);
}
.cell-editor.stale {
    border-style: dashed;
}
.cell-head {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 4px;
}
.cell-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--cb-text-secondary);
}
.spacer {
    flex: 1;
}
.badge {
    font-size: 11px;
    line-height: 16px;
    padding: 0 5px;
    border-radius: 3px;
}
.badge.stale {
    background: var(--cb-bg-sunken);
    color: var(--cb-text-tertiary);
}
.badge.warning {
    background: rgba(239, 170, 23, 0.16);
    color: #9a6700;
}
.cell-text :deep(textarea) {
    padding: 0;
    background: transparent;
    font-family: var(--cb-mono);
    font-size: 13px;
    line-height: 19px;
    color: var(--cb-text);
}
.cell-text :deep(.n-input__border),
.cell-text :deep(.n-input__state-border) {
    display: none;
}
.cell-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 4px;
    font-size: 11px;
    color: var(--cb-text-tertiary);
}
.error {
    color: var(--cb-danger);
}
</style>
