<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  isRejected?: boolean;
  title?: string;
  description?: string;
}

const props = withDefaults(defineProps<Props>(), {
  isRejected: false,
  title: '',
  description: '',
});

const { t } = useI18n();

const displayTitle = computed(() => {
  if (props.isRejected) return t('apply_job.waiting_result.rejected_title');
  return props.title || t('apply_job.waiting_result.waiting_title');
});

const displayDescription = computed(() => {
  if (props.isRejected) {
    return props.description || t('apply_job.waiting_result.rejected_description');
  }
  return props.description || t('apply_job.waiting_result.waiting_description');
});
</script>

<template>
  <div class="pb-8">
    <div class="flex flex-col items-center py-6 text-center">
      <!-- Waiting Image / Rejected Icon -->
      <img
        v-if="!isRejected"
        src="/images/apply-review.svg"
        alt="Waiting for Result"
        class="mb-8 h-72 w-auto object-contain"
      />
      <img v-else src="/images/x-icon.svg" alt="Review Rejected" class="mb-8 h-72 w-auto object-contain" />

      <!-- Title -->
      <h3 class="mb-4 text-2xl font-semibold text-gray-900">
        {{ displayTitle }}
      </h3>

      <!-- Description -->
      <p class="max-w-lg text-base text-gray-600">
        {{ displayDescription }}
      </p>
    </div>
  </div>
</template>
