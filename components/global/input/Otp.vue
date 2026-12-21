<template>
  <div class="flex flex-row gap-3 sm:gap-4">
    <input
      v-for="(value, index) in otp"
      :ref="(el) => (otpRefs[index] = el as HTMLInputElement | null)"
      :key="index"
      v-model="otp[index]"
      type="text"
      inputmode="numeric"
      maxlength="1"
      :disabled="disabled"
      :class="{ 'pointer-events-none': isBlocked(index), 'border-primary-500': otp[index] }"
      class="border-line-300 focus:ring-primary-100 h-[3.125rem] w-full max-w-[55px] rounded-2xl border bg-white text-center text-neutral-500 focus:ring-2 focus:outline-none sm:w-20 sm:max-w-20"
      @input="onInput(index, $event)"
      @paste="onPaste($event)"
      @keydown.backspace="onBackspace(index)"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';

const props = defineProps({
  length: {
    type: Number,
    default: 6,
  },
  modelValue: {
    type: String,
    default: '',
  },
  clearField: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['update:modelValue']);

const otp = ref(props.modelValue.split('').concat(Array(props.length).fill('')).slice(0, props.length));
const otpRefs = ref<(HTMLInputElement | null)[]>([]);

const isNumeric = (value: string) => /^[0-9]$/.test(value);

const onInput = (index: number, event: Event) => {
  const value = (event.target as HTMLInputElement).value;

  if (isNumeric(value)) {
    otp.value[index] = value;
    emit('update:modelValue', otp.value.join(''));

    if (index < props.length - 1 && otp.value[index]) {
      otpRefs.value[index + 1]?.focus();
    }
  } else {
    otp.value[index] = '';
  }
};

const onBackspace = (index: number) => {
  if (index > 0 && !otp.value[index]) {
    const prevIndex = index - 1;
    otpRefs.value[prevIndex]?.focus();
  }
  emit('update:modelValue', otp.value.join(''));
};

const onPaste = (event: ClipboardEvent) => {
  event.preventDefault();
  if (!event.clipboardData) return;
  const pasteData = event.clipboardData.getData('text').split('').slice(0, props.length);

  otp.value = pasteData.concat(Array(props.length - pasteData.length).fill(''));
  emit('update:modelValue', otp.value.join(''));

  const firstEmptyIndex = otp.value.findIndex((val) => !val);
  if (firstEmptyIndex !== -1) {
    otpRefs.value[firstEmptyIndex]?.focus();
  } else {
    otpRefs.value[otp.value.length - 1]?.focus();
  }
};

const isBlocked = (index: number) => {
  const otpLength = otp.value.join('').length;
  return Math.min(otpLength, props.length - 1) !== index;
};

watch(
  () => props.clearField,
  (newValue) => {
    if (newValue) {
      otp.value = Array(props.length).fill('');
      emit('update:modelValue', otp.value.join(''));
    }
  },
);

watch(
  () => props.modelValue,
  (newValue) => {
    otp.value = newValue.split('').concat(Array(props.length).fill('')).slice(0, props.length);
  },
);

onMounted(() => {
  otpRefs.value[0]?.focus();
});
</script>
