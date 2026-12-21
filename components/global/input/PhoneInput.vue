<script setup lang="ts">
import { COUNTRY_CODES } from '~/constants/countryCodes';

const props = defineProps<{
  modelValue: string;
  name?: string;
  defaultCode?: string;
  placeholder?: string;
  invalid?: boolean;
}>();

const emit = defineEmits(['update:modelValue', 'blur']);

const selectedCode = ref(props.defaultCode || '+62');
const phoneNumber = ref('');

// Sync from modelValue on mount and changes
watch(
  () => props.modelValue,
  (newVal) => {
    if (!newVal) {
      phoneNumber.value = '';
      return;
    }

    const country = COUNTRY_CODES.find((c) => newVal.startsWith(c.code));
    if (country) {
      selectedCode.value = country.code;
      phoneNumber.value = newVal.slice(country.code.length).replace(/[^0-9]/g, '');
    } else {
      // If it doesn't start with any known code, assume it's just the number
      // and keep the current selectedCode
      phoneNumber.value = newVal.replace(/[^0-9]/g, '');
    }
  },
  { immediate: true },
);

// Update modelValue when either parts change
const updateValue = () => {
  // Remove leading zero if any
  let cleanNumber = phoneNumber.value.replace(/[^0-9]/g, '');
  if (cleanNumber.startsWith('0')) {
    cleanNumber = cleanNumber.slice(1);
  }
  phoneNumber.value = cleanNumber;

  const fullValue = cleanNumber ? `${selectedCode.value}${cleanNumber}` : '';
  emit('update:modelValue', fullValue);
};

const onPhoneKeyDown = (e: KeyboardEvent) => {
  // Allow navigation and deletion keys
  const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
  if (allowedKeys.includes(e.key)) return;

  // Prevent non-numeric keys
  if (!/^[0-9]$/.test(e.key)) {
    e.preventDefault();
  }
};

const onPhonePaste = (e: ClipboardEvent) => {
  const pasteData = e.clipboardData?.getData('text') || '';
  if (!/^[0-9]+$/.test(pasteData)) {
    e.preventDefault();
  }
};

const onPhoneInput = (e: Event) => {
  const target = e.target as HTMLInputElement;
  // Final cleanup for safety
  target.value = target.value.replace(/[^0-9]/g, '');
  phoneNumber.value = target.value;
  updateValue();
};

watch(selectedCode, updateValue);
</script>

<template>
  <div class="w-full">
    <div
      class="focus-within:border-primary-500 focus-within:ring-primary-500 flex w-full min-w-0 overflow-hidden rounded-xl border border-gray-300 focus-within:ring-1"
      :class="{ '!border-red-500': invalid }"
    >
      <PSelect
        v-model="selectedCode"
        :options="COUNTRY_CODES"
        option-label="code"
        option-value="code"
        class="!w-[110px] !flex-none !rounded-none !border-0 !shadow-none !ring-0"
        :invalid="invalid"
      >
        <template #value="slotProps">
          <div v-if="slotProps.value" class="flex items-center gap-1.5 py-2.5 pl-3 text-sm">
            <span class="flex-none">{{ COUNTRY_CODES.find((c) => c.code === slotProps.value)?.flag }}</span>
            <span class="flex-none font-medium">{{ slotProps.value }}</span>
          </div>
        </template>
        <template #option="slotProps">
          <div class="flex items-center gap-2 text-sm">
            <span>{{ slotProps.option.flag }}</span>
            <span>{{ slotProps.option.name }} ({{ slotProps.option.code }})</span>
          </div>
        </template>
      </PSelect>
      <div class="h-6 self-center border-r border-gray-200"></div>
      <PInputText
        v-model="phoneNumber"
        type="text"
        inputmode="numeric"
        class="!min-w-0 !flex-1 !rounded-none !border-0 py-2.5 text-sm !shadow-none !ring-0"
        :placeholder="placeholder || '8123456789'"
        :invalid="invalid"
        @keydown="onPhoneKeyDown"
        @paste="onPhonePaste"
        @input="onPhoneInput"
        @blur="emit('blur')"
      />
    </div>
  </div>
</template>

<style scoped>
:deep(.p-select-label) {
  padding: 0 0.75rem;
}
:deep(.p-select-dropdown) {
  width: 2rem;
}
</style>
