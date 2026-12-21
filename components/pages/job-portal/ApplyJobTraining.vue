<script setup lang="ts">
// Training & Learning step component
const { t } = useI18n();
</script>

<template>
  <div class="container mx-auto max-w-[800px] px-4 pb-8">
    <div class="flex flex-col items-center py-12 text-center">
      <!-- Training Image -->
      <img src="/images/training-learning.svg" alt="Training & Learning" class="mb-8 h-72 w-auto object-contain" />

      <!-- Title -->
      <h3 class="mb-4 text-2xl font-semibold text-gray-900">{{ t('apply_job.training.title') }}</h3>

      <!-- Description -->
      <p class="max-w-lg text-base text-gray-600">
        {{ t('apply_job.training.description') }}
      </p>
    </div>
  </div>
</template>
