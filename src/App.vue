<script setup>
import { computed, onMounted, ref, watchEffect } from 'vue';
import {
    NConfigProvider,
    NDialogProvider,
    NGlobalStyle,
    NMessageProvider,
    darkTheme,
    dateEnUS,
    dateZhCN,
    enUS,
    zhCN
} from 'naive-ui';
import AppShell from './components/AppShell.vue';
import { useSettingsStore } from './stores/settings';
import i18n from './i18n';

const settings = useSettingsStore();
const systemDark = ref(window.matchMedia('(prefers-color-scheme: dark)').matches);

const isDark = computed(() => settings.theme === 'dark' || (settings.theme === 'system' && systemDark.value));
const theme = computed(() => (isDark.value ? darkTheme : null));
const naiveLocale = computed(() => (settings.locale === 'zh-CN' ? zhCN : enUS));
const naiveDateLocale = computed(() => (settings.locale === 'zh-CN' ? dateZhCN : dateEnUS));

watchEffect(() => {
    document.documentElement.classList.toggle('cb-dark', isDark.value);
});

onMounted(async () => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', (event) => {
        systemDark.value = event.matches;
    });
    await settings.load();
    i18n.global.locale.value = settings.locale;
});
</script>

<template>
    <NConfigProvider :theme="theme" :locale="naiveLocale" :date-locale="naiveDateLocale">
        <NGlobalStyle />
        <NMessageProvider>
            <NDialogProvider>
                <AppShell />
            </NDialogProvider>
        </NMessageProvider>
    </NConfigProvider>
</template>
