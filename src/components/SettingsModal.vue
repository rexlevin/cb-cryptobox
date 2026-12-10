<script setup>
import { NModal, NRadio, NRadioGroup, NSelect, NSwitch } from 'naive-ui';
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '../stores/settings';

defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(['update:show']);
const settings = useSettingsStore();
const { t } = useI18n();

const localeOptions = [
    { label: '简体中文', value: 'zh-CN' },
    { label: 'English', value: 'en-US' }
];

const shortcuts = [
    ['Ctrl+T', 'shortcuts.newTab'],
    ['Ctrl+W', 'shortcuts.closeTab'],
    ['Ctrl+Tab', 'shortcuts.nextTab'],
    ['Ctrl+Shift+Tab', 'shortcuts.prevTab'],
    ['Ctrl+PageDown', 'shortcuts.nextTab'],
    ['Ctrl+PageUp', 'shortcuts.prevTab'],
    ['Ctrl+Shift+PageDown', 'shortcuts.moveTabNext'],
    ['Ctrl+Shift+PageUp', 'shortcuts.moveTabPrev'],
    ['Ctrl+K', 'shortcuts.openOpPicker'],
    ['Ctrl+Enter', 'shortcuts.recomputeAll'],
    ['Ctrl+Shift+C', 'shortcuts.copyOutput'],
    ['Ctrl+,', 'shortcuts.openSettings'],
    ['Ctrl+=', 'shortcuts.zoomIn'],
    ['Ctrl+-', 'shortcuts.zoomOut'],
    ['Ctrl+0', 'shortcuts.zoomReset'],
    ['Ctrl+鼠标滚轮', 'shortcuts.zoomIn'],
    ['Ctrl+Q', 'shortcuts.exit']
];

const version = window.api.getVersion();
const repositoryUrl = 'https://github.com/rexlevin/cb-cryptobox';

function openRepository() {
    window.api.openExternal(repositoryUrl);
}
</script>

<template>
    <NModal
        :show="show"
        preset="card"
        :title="t('settings.title')"
        style="width: 640px; max-height: 90vh"
        @update:show="emit('update:show', $event)"
    >
        <div class="settings-body">
            <div class="settings-row">
                <span class="settings-label">{{ t('settings.language') }}</span>
                <NSelect
                    :value="settings.locale"
                    :options="localeOptions"
                    style="width: 180px"
                    @update:value="settings.setLocale"
                />
            </div>
            <div class="settings-row">
                <span class="settings-label">{{ t('settings.theme') }}</span>
                <NRadioGroup :value="settings.theme" @update:value="settings.setTheme">
                    <NRadio value="light">{{ t('settings.themeLight') }}</NRadio>
                    <NRadio value="dark">{{ t('settings.themeDark') }}</NRadio>
                    <NRadio value="system">{{ t('settings.themeSystem') }}</NRadio>
                </NRadioGroup>
            </div>
            <div class="settings-row">
                <span class="settings-label">{{ t('settings.saveSecrets') }}</span>
                <div class="settings-inline">
                    <NSwitch :value="settings.saveSecrets" @update:value="settings.setSaveSecrets" />
                    <span class="settings-hint">{{ t('settings.saveSecretsHint') }}</span>
                </div>
            </div>
            <div class="settings-section-title">{{ t('settings.shortcuts') }}</div>
            <div class="shortcut-table">
                <div v-for="[key, label] in shortcuts" :key="key" class="shortcut-row">
                    <kbd>{{ key }}</kbd>
                    <span>{{ t(label) }}</span>
                </div>
            </div>
            <div class="settings-section-title">{{ t('settings.about') }}</div>
            <div class="settings-row">
                <span class="settings-label">CryptoBox</span>
                <span>{{ t('settings.version') }} {{ version }}</span>
            </div>
            <div class="settings-row">
                <span class="settings-label">{{ t('settings.repository') }}</span>
                <a class="repo-link" :href="repositoryUrl" @click.prevent="openRepository">{{ repositoryUrl }}</a>
            </div>
        </div>
    </NModal>
</template>

<style scoped>
.settings-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: 68vh;
    overflow-y: auto;
    padding-right: 4px;
}
.repo-link {
    color: var(--cb-accent);
    text-decoration: none;
    word-break: break-all;
}
.repo-link:hover {
    text-decoration: underline;
}
.settings-row {
    display: flex;
    align-items: center;
    gap: 16px;
}
.settings-label {
    width: 110px;
    flex: none;
    font-size: 13px;
    color: var(--cb-text-secondary);
}
.settings-inline {
    display: flex;
    align-items: center;
    gap: 10px;
}
.settings-hint {
    font-size: 12px;
    color: var(--cb-text-tertiary);
}
.settings-section-title {
    margin-top: 6px;
    font-size: 13px;
    font-weight: 500;
}
.shortcut-table {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 24px;
}
.shortcut-row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    color: var(--cb-text-secondary);
}
</style>
