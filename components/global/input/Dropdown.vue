<script setup lang="ts">
import { computed } from 'vue';

interface Option {
  label: string;
  value: string | number;
}

const props = defineProps<{
  modelValue: string | number | null;
  name: string;
  label: string;
  options: Option[];
  invalid?: boolean;
  error?: string;
  filter?: boolean;
  optionLabel?: string;
  optionValue?: string;
  disabled?: boolean;
  required?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number | null): void;
}>();

const selectedValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});
</script>

<template>
  <div class="flex w-full flex-col gap-2">
    <p class="text-[2.917vw] font-medium sm:text-sm">
      {{ props.label }}
      <span v-if="props.required" class="text-red-500">*</span>
    </p>

    <PSelect
      v-model="selectedValue"
      :name="props.name"
      class="w-full rounded-xl py-[1.25vw] text-[2.917vw] placeholder:text-neutral-400 sm:py-1.5 sm:text-sm"
      :placeholder="`-- Select ${props.label.toLowerCase()} --`"
      :options="props.options"
      :option-label="optionLabel ? optionLabel : 'label'"
      :option-value="optionValue ? optionValue : 'value'"
      pt:option-label:class="text-[2.188vw] sm:text-sm"
      :filter="filter"
      :disabled="disabled"
      :invalid="Boolean(props.invalid)"
    />

    <PMessage v-if="props.error" severity="error" size="small" variant="simple">
      {{ props.error }}
    </PMessage>
  </div>
</template>

<style>
/*
 * Modern, thin custom scrollbar for this dropdown's option list.
 *
 * Not `scoped`: PrimeVue's Select overlay (the floating options panel) is
 * teleported straight to <body> when it opens, so it's never a DOM
 * descendant of this component while it's rendered here — a `scoped`
 * `:deep()` rule literally cannot reach it. `.p-select-list-container` is
 * PrimeVue's own class name (not one we invented), so this only affects
 * the scrollbar's look wherever a PrimeVue Select's list scrolls — purely
 * cosmetic, no spacing/layout change, so it can't break any other menu.
 */
.p-select-list-container {
  scrollbar-width: thin;
  scrollbar-color: var(--p-primary-300) transparent;
}
.p-select-list-container::-webkit-scrollbar {
  width: 6px;
}
.p-select-list-container::-webkit-scrollbar-track {
  background: transparent;
}
.p-select-list-container::-webkit-scrollbar-thumb {
  background-color: var(--p-primary-300);
  border-radius: 9999px;
}
.p-select-list-container::-webkit-scrollbar-thumb:hover {
  background-color: var(--p-primary-400);
}
</style>
