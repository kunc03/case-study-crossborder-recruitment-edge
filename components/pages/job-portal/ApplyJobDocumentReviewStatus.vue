<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <div class="container mx-auto max-w-[800px] px-4 pb-8">
    <div class="flex flex-col items-center py-12 text-center">
      <!-- Document Review Image -->
      <img src="/images/apply-review.svg" alt="Document Review" class="mb-8 h-72 w-auto object-contain" />

      <!-- Title -->
      <h3 class="mb-4 text-2xl font-semibold text-gray-900">
        {{ t('apply_job.document_review.title') }}
      </h3>

      <!-- Description -->
      <p class="max-w-lg text-base text-gray-600">
        {{ t('apply_job.document_review.description') }}
      </p>

      <!-- Badge/Status Info -->
      <div
        class="mt-8 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700"
      >
        <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
            clip-rule="evenodd"
          />
        </svg>
        Our team is verifying your uploaded documents
      </div>
    </div>
  </div>
</template>
