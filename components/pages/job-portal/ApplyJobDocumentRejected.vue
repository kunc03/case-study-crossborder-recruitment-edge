<script setup lang="ts">
import type { ApplicationFiles } from '~/services/jobApplication';

const props = defineProps<{
  existingFiles?: ApplicationFiles | null;
  submitting?: boolean;
  note?: string;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  submit: [data: Record<string, File | null>];
}>();

const handleSubmit = (data: Record<string, File | null>) => {
  emit('submit', data);
};
</script>

<template>
  <div class="container mx-auto max-w-[600px] px-4 pb-8">
    <!-- Rejection Alert -->
    <div class="mb-6 rounded-2xl border border-red-100 bg-red-50 p-6">
      <div class="flex items-start gap-3">
        <div class="mt-0.5 flex-shrink-0">
          <svg class="h-5 w-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <div>
          <h4 class="mb-1 text-lg font-semibold text-red-900">
            {{ t('apply_job.document_rejected.title') }}
          </h4>
          <p class="mb-4 text-sm text-red-700">
            {{ t('apply_job.document_rejected.description') }}
          </p>

          <div v-if="note" class="rounded-xl border border-red-200 bg-white/50 p-4">
            <p class="mb-1 text-xs font-semibold tracking-wider text-red-900 uppercase">Correction Note:</p>
            <p class="text-sm whitespace-pre-line text-gray-800">{{ note }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Re-upload Form -->
    <PagesJobPortalApplyJobDocumentPreparation
      :existing-files="existingFiles"
      :submitting="submitting"
      @submit="handleSubmit"
    />
  </div>
</template>
