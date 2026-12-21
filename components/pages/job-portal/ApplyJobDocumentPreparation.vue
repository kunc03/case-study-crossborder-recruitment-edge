<script setup lang="ts">
import type { ApplicationFiles } from '~/services/jobApplication';
import DocumentUploadSpace from '~/components/global/DocumentUploadSpace.vue';

const props = defineProps<{
  existingFiles?: ApplicationFiles | null;
  submitting?: boolean;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  submit: [data: Record<string, File | string | null>];
}>();

const handleSubmit = () => {
  if (props.submitting) return;

  emit('submit', {});
};
</script>

<template>
  <div class="container mx-auto max-w-[800px] space-y-6 px-0 pb-8 sm:px-4">
    <!-- Space Upload Dokumen (Tahap Document Preparation) -->
    <DocumentUploadSpace step-context="document_preparation" />

    <!-- Submit Button -->
    <div class="flex justify-center pt-2">
      <button
        type="button"
        class="flex cursor-pointer items-center gap-2 rounded-xl px-12 py-3 text-sm font-semibold transition-colors"
        :class="
          !submitting
            ? 'bg-primary-600 hover:bg-primary-700 text-white'
            : 'cursor-not-allowed bg-gray-300 text-gray-500'
        "
        :disabled="submitting"
        @click="handleSubmit"
      >
        <svg v-if="submitting" class="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke-width="4" />
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        {{ submitting ? t('apply_job.document_prep.submitting') : t('apply_job.document_prep.submit') }}
      </button>
    </div>
  </div>
</template>
