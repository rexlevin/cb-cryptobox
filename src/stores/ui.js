import { defineStore } from 'pinia';

export const useUiStore = defineStore('ui', {
    state: () => ({
        settingsOpen: false,
        opPickerOpen: false,
        zoom: 1
    })
});
