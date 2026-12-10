<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { NInput, NModal, NTag } from 'naive-ui';
import { useI18n } from 'vue-i18n';
import { CATEGORIES, listVariants, localized } from '../core/ops/index.js';

const props = defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(['update:show', 'select']);
const { t, locale } = useI18n();

const query = ref('');
const highlight = ref(0);
const searchRef = ref(null);
const listRef = ref(null);

const allVariants = computed(() => listVariants(locale.value));
const filtered = computed(() => {
    const keyword = query.value.trim().toLowerCase();
    if (!keyword) return allVariants.value;
    return allVariants.value.filter((item) =>
        item.name.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword) ||
        item.opId.toLowerCase().includes(keyword)
    );
});

function categoryName(id) {
    const category = CATEGORIES.find((item) => item.id === id);
    return category ? localized(category.name, locale.value) : id;
}

function close() {
    emit('update:show', false);
}

function choose(item) {
    if (!item) return;
    emit('select', { opId: item.opId, direction: item.direction });
    close();
}

function scrollHighlight() {
    nextTick(() => {
        if (!listRef.value) return;
        const active = listRef.value.querySelector('[data-highlight="true"]');
        if (active) active.scrollIntoView({ block: 'nearest' });
    });
}

function onKeydown(event) {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        highlight.value = Math.max(0, Math.min(filtered.value.length - 1, highlight.value + 1));
        scrollHighlight();
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        highlight.value = Math.max(0, highlight.value - 1);
        scrollHighlight();
    } else if (event.key === 'Enter') {
        event.preventDefault();
        choose(filtered.value[highlight.value]);
    } else if (event.key === 'Escape') {
        event.preventDefault();
        close();
    }
}

watch(() => props.show, async (visible) => {
    if (!visible) return;
    query.value = '';
    highlight.value = 0;
    await nextTick();
    if (searchRef.value && searchRef.value.focus) searchRef.value.focus();
});

watch(filtered, () => {
    highlight.value = 0;
});
</script>

<template>
    <NModal
        :show="show"
        preset="card"
        :title="t('picker.title')"
        style="width: 620px"
        @update:show="emit('update:show', $event)"
    >
        <NInput
            ref="searchRef"
            v-model:value="query"
            :placeholder="t('picker.placeholder')"
            clearable
            @keydown="onKeydown"
        />
        <div ref="listRef" class="picker-list">
            <div
                v-for="(item, index) in filtered"
                :key="item.key"
                class="picker-item"
                :class="{ active: index === highlight }"
                :data-highlight="index === highlight"
                @mouseenter="highlight = index"
                @click="choose(item)"
            >
                <div class="picker-main">
                    <span class="picker-name">{{ item.name }}</span>
                    <NTag size="tiny" :bordered="false">{{ categoryName(item.category) }}</NTag>
                </div>
                <div class="picker-desc">{{ item.description }}</div>
            </div>
            <div v-if="filtered.length === 0" class="picker-empty">{{ t('picker.noResult') }}</div>
        </div>
    </NModal>
</template>

<style scoped>
.picker-list {
    max-height: 420px;
    margin-top: 10px;
    overflow-y: auto;
}
.picker-item {
    padding: 8px 10px;
    border-radius: 8px;
    cursor: pointer;
}
.picker-item.active {
    background: rgba(128, 128, 128, 0.12);
}
.picker-main {
    display: flex;
    align-items: center;
    gap: 8px;
}
.picker-name {
    font-size: 13px;
    font-weight: 500;
}
.picker-desc {
    margin-top: 2px;
    font-size: 12px;
    color: #888;
}
.picker-empty {
    padding: 24px 0;
    text-align: center;
    color: #888;
}
</style>
