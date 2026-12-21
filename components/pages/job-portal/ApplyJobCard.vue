<script setup lang="ts">
interface Props {
  jobId: string;
  companyName: string;
  jobTitle: string;
  salary?: string;
  location?: string;
}

defineProps<Props>();

const { t } = useI18n();
</script>

<template>
  <div class="rounded-2xl bg-white p-6 shadow-sm lg:hidden">
    <!-- Header -->
    <div class="mb-4 flex items-center justify-between border-b border-gray-100 pb-4">
      <h2 class="text-lg font-semibold text-gray-900">{{ t('apply_job.card.apply_for') }}</h2>
      <NuxtLink
        :to="`/job/${jobId}`"
        class="text-primary-600 hover:text-primary-700 flex items-center gap-2 text-sm font-medium"
      >
        {{ t('apply_job.card.view_detail') }}
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" stroke-width="1.5" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 16l4-4-4-4M8 12h8" />
        </svg>
      </NuxtLink>
    </div>

    <!-- Job Info -->
    <div class="space-y-2">
      <p class="text-sm text-gray-500">{{ companyName }}</p>
      <h3 class="text-xl font-bold text-gray-900">{{ jobTitle }}</h3>

      <div class="mt-4 flex flex-wrap gap-8">
        <div>
          <p class="text-sm text-gray-500">{{ t('apply_job.card.salary') }}</p>
          <p class="font-semibold text-gray-900">{{ salary || '-' }}</p>
        </div>
        <div>
          <p class="text-sm text-gray-500">{{ t('apply_job.card.location') }}</p>
          <p class="font-semibold text-gray-900">{{ location || '-' }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
