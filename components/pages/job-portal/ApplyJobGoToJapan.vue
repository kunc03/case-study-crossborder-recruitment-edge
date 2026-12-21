<script setup lang="ts">
import DocumentUploadSpace from '~/components/global/DocumentUploadSpace.vue';
const { t } = useI18n();
</script>

<template>
  <div class="container mx-auto max-w-[900px] space-y-6 px-4 pb-8">
    <div class="flex flex-col items-center py-6 text-center">
      <!-- Go To Japan Image -->
      <img src="/images/goto-japan.svg" alt="Go To Japan" class="mb-4 h-48 w-auto object-contain" />

      <!-- Title -->
      <h3 class="mb-2 text-2xl font-bold text-gray-900">{{ t('apply_job.go_to_japan.title') }}</h3>

      <!-- Description -->
      <p class="max-w-lg text-sm text-gray-600">
        {{ t('apply_job.go_to_japan.description') }}
      </p>
    </div>

    <!-- Space Upload Dokumen (Tahap 11: Go To Japan) -->
    <DocumentUploadSpace step-context="goto_japan" />
  </div>
</template>
