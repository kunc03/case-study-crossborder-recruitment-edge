<script setup lang="ts">
const props = defineProps<{
  searchQuery: string;
  totalJobs: number;
}>();

const emit = defineEmits<{
  'update:searchQuery': [value: string];
}>();

const { t } = useI18n();

const localSearch = computed({
  get: () => props.searchQuery,
  set: (value) => emit('update:searchQuery', value),
});
</script>

<template>
  <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <!-- Search Field -->
    <div class="relative w-full sm:max-w-md">
      <IconSearch class="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
      <input
        v-model="localSearch"
        type="text"
        :placeholder="t('archive_jobs.search_placeholder')"
        class="focus:border-primary-500 focus:ring-primary-500 w-full rounded-lg border border-gray-300 py-3 pr-4 pl-10 text-sm focus:ring-1 focus:outline-none"
      />
    </div>
    <!-- Total Jobs -->
    <div class="text-sm text-gray-600">
      <span class="font-semibold text-gray-900">{{ t('archive_jobs.total_jobs', { count: totalJobs }) }}</span>
    </div>
  </div>
</template>
