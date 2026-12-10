<script setup>
import { NInput, NInputNumber, NSelect, NSwitch } from 'naive-ui';
import { localized } from '../core/ops/index.js';

const props = defineProps({
    schema: { type: Array, required: true },
    modelValue: { type: Object, required: true },
    locale: { type: String, required: true }
});
const emit = defineEmits(['update:modelValue']);

function update(key, value) {
    emit('update:modelValue', { ...props.modelValue, [key]: value });
}

function selectOptions(param) {
    return param.options.map((option) => ({
        label: localized(option.label, props.locale),
        value: option.value
    }));
}

function placeholderOf(param) {
    return param.placeholder ? localized(param.placeholder, props.locale) : '';
}
</script>

<template>
    <div class="param-form">
        <div v-for="param in schema" :key="param.key" class="param-row">
            <label class="param-label">{{ localized(param.label, locale) }}</label>
            <div class="param-control">
                <NInput
                    v-if="param.type === 'text'"
                    :value="modelValue[param.key]"
                    :type="param.secret ? 'password' : 'text'"
                    :show-password-on="param.secret ? 'click' : undefined"
                    :placeholder="placeholderOf(param)"
                    @update:value="update(param.key, $event)"
                />
                <NInput
                    v-else-if="param.type === 'textarea'"
                    type="textarea"
                    :value="modelValue[param.key]"
                    :placeholder="placeholderOf(param)"
                    @update:value="update(param.key, $event)"
                />
                <NSelect
                    v-else-if="param.type === 'select'"
                    :value="modelValue[param.key]"
                    :options="selectOptions(param)"
                    @update:value="update(param.key, $event)"
                />
                <NInputNumber
                    v-else-if="param.type === 'number'"
                    :value="modelValue[param.key]"
                    :min="param.min"
                    :max="param.max"
                    @update:value="update(param.key, $event)"
                />
                <NSwitch
                    v-else-if="param.type === 'switch'"
                    :value="modelValue[param.key]"
                    @update:value="update(param.key, $event)"
                />
            </div>
        </div>
    </div>
</template>

<style scoped>
.param-form {
    display: grid;
    grid-template-columns: 110px minmax(0, 1fr);
    gap: 8px 12px;
    padding: 8px 0 10px;
}
.param-row {
    display: contents;
}
.param-label {
    align-self: center;
    font-size: 12px;
    color: var(--cb-text-secondary);
}
.param-control {
    min-width: 0;
}
</style>
