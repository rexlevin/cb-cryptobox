import { defineStore } from 'pinia';
import i18n from '../i18n';

function defaultLocale() {
    const language = navigator.language || '';
    return language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US';
}

export const useSettingsStore = defineStore('settings', {
    state: () => ({
        locale: defaultLocale(),
        theme: 'system',
        saveSecrets: true,
        loaded: false
    }),
    actions: {
        async load() {
            if (this.loaded) return;
            try {
                const saved = await window.api.storeGet('settings', 'settings');
                if (saved && typeof saved === 'object') {
                    if (saved.locale === 'zh-CN' || saved.locale === 'en-US') this.locale = saved.locale;
                    if (saved.theme === 'light' || saved.theme === 'dark' || saved.theme === 'system') this.theme = saved.theme;
                    if (typeof saved.saveSecrets === 'boolean') this.saveSecrets = saved.saveSecrets;
                }
            } catch (error) {
                console.error('[cb-cryptobox] 读取设置失败: %o', error);
            }
            this.loaded = true;
            i18n.global.locale.value = this.locale;
        },
        async save() {
            try {
                await window.api.storeSet('settings', 'settings', {
                    locale: this.locale,
                    theme: this.theme,
                    saveSecrets: this.saveSecrets
                });
            } catch (error) {
                console.error('[cb-cryptobox] 保存设置失败: %o', error);
            }
        },
        setLocale(locale) {
            this.locale = locale;
            i18n.global.locale.value = locale;
            this.save();
        },
        setTheme(theme) {
            this.theme = theme;
            this.save();
        },
        setSaveSecrets(value) {
            this.saveSecrets = value;
            this.save();
        }
    }
});
