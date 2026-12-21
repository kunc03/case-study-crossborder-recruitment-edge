<script setup lang="ts">
const { t } = useI18n();

const goToJobPortal = () => {
  navigateTo('/job');
};
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16">
    <img
      src="/images/empty-job-archive.svg"
      :alt="t('archive_jobs.empty.alt')"
      class="mb-8 h-48 w-auto"
    />
    <h3 class="mb-4 text-xl font-semibold text-gray-700">{{ t('archive_jobs.empty.title') }}</h3>
    <p class="mb-6 text-gray-500">{{ t('archive_jobs.empty.description') }}</p>
    <PButton
      :label="t('archive_jobs.empty.button')"
      class="bg-primary-600 hover:bg-primary-700 rounded-lg px-8 py-3 text-white"
      @click="goToJobPortal"
    />
  </div>
</template>
