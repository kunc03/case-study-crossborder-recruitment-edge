<script setup lang="ts">
import { ref } from 'vue';

const { t } = useI18n();

const emit = defineEmits<{
  submit: [file: File];
}>();

const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

const triggerFileInput = () => {
  fileInputRef.value?.click();
};

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    selectedFile.value = target.files[0];
  }
};

const removeFile = () => {
  selectedFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

const handleSubmit = () => {
  if (!selectedFile.value) {
    return;
  }
  emit('submit', selectedFile.value);
};

const getFileName = (file: File | null) => {
  if (!file) return '';
  return file.name.length > 30 ? file.name.substring(0, 27) + '...' : file.name;
};
</script>

<template>
  <div class="container mx-auto max-w-[600px] px-4 pb-8">
    <div class="rounded-2xl bg-white p-8 shadow-sm">
      <!-- Title -->
      <h3 class="mb-6 text-xl font-semibold text-gray-900">{{ t('apply_job.offering_training.title') }}</h3>

      <!-- Upload Label -->
      <p class="mb-3 text-sm font-medium text-gray-700">{{ t('apply_job.offering_training.upload_proof') }}</p>

      <!-- File Upload Field -->
      <div
        class="mb-6 flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 px-4 py-3 transition-colors hover:border-gray-300"
        @click="triggerFileInput"
      >
        <span class="text-sm" :class="selectedFile ? 'text-gray-900' : 'text-gray-500'">
          {{ selectedFile ? getFileName(selectedFile) : t('apply_job.offering_training.click_to_upload') }}
        </span>

        <!-- Remove button or Upload icon -->
        <button
          v-if="selectedFile"
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition-colors hover:bg-red-200"
          @click.stop="removeFile"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <IconUpload v-else class="text-primary-600 h-5 w-5" />
      </div>

      <input ref="fileInputRef" type="file" class="hidden" accept=".pdf,.jpg,.jpeg,.png" @change="handleFileChange" />

      <!-- Submit Button -->
      <div class="flex justify-end">
        <button
          type="button"
          class="rounded-xl px-8 py-3 text-sm font-semibold transition-colors"
          :class="
            selectedFile
              ? 'bg-primary-600 hover:bg-primary-700 text-white'
              : 'cursor-not-allowed bg-gray-300 text-gray-500'
          "
          :disabled="!selectedFile"
          @click="handleSubmit"
        >
          {{ t('apply_job.offering_training.submit') }}
        </button>
      </div>
    </div>
  </div>
</template>
