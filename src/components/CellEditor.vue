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
let localEdit = false;
let timer = null;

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
        if (localEdit) return;
        display.value = props.cell.display;
        text.value = formatByEncoding(props.cell.data, props.cell.display);
    },
    { immediate: true }
);

function onInput(value) {
    text.value = value;
    localEdit = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        emit('edit', { index: props.index, text: text.value, display: display.value });
        localEdit = false;
    }, 200);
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
                style="width: 96px"
                @update:value="onDisplayChange"
            />
            <NButton quaternary circle size="tiny" :title="t('pipeline.copy')" @click="copy">
                <template #icon><NIcon :component="Copy" /></template>
            </NButton>
            <NButton quaternary circle size="tiny" :title="t('pipeline.paste')" @click="paste">
                <template #icon><NIcon :component="Paste" /></template>
            </NButton>
            <NButton quaternary circle size="tiny" :title="t('pipeline.clear')" @click="clear">
                <template #icon><NIcon :component="Renew" /></template>
            </NButton>
        </div>
        <NInput
            :value="text"
            type="textarea"
            :autosize="{ minRows: 3, maxRows: 12 }"
            class="cell-text"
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
    border: 1px solid rgba(128, 128, 128, 0.25);
    border-radius: 8px;
    padding: 8px 10px;
    background: rgba(128, 128, 128, 0.04);
}
.cell-editor.output {
    border-color: rgba(128, 128, 128, 0.35);
}
.cell-editor.stale {
    border-style: dashed;
}
.cell-head {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 6px;
}
.cell-label {
    font-size: 12px;
    font-weight: 500;
    color: #666;
}
.spacer {
    flex: 1;
}
.badge {
    font-size: 11px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 999px;
}
.badge.stale {
    background: rgba(128, 128, 128, 0.16);
    color: #777;
}
.badge.warning {
    background: rgba(239, 170, 23, 0.16);
    color: #9a6700;
}
.cell-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 6px;
    font-size: 11px;
    color: #888;
}
.error {
    color: #d03050;
}
.cell-text :deep(textarea) {
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-size: 13px;
    line-height: 20px;
}
</style>
