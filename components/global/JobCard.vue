<script setup lang="ts">
import type { JobCardData } from '~/utils/jobMapper';

const props = defineProps<{
  job: JobCardData;
  isBookmarked?: boolean;
}>();

const emit = defineEmits<{
  share: [job: JobCardData];
  bookmark: [job: JobCardData];
  apply: [job: JobCardData];
}>();

function handleShare() {
  emit('share', props.job);
}

function handleBookmark() {
  emit('bookmark', props.job);
}

function handleApplyNow() {
  emit('apply', props.job);
}
</script>

<template>
  <div
    class="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
  >
    <!-- Company -->
    <NuxtLink
      v-if="job.id"
      :to="`/company/${job.id}`"
      class="text-primary-500 hover:text-primary-600 mb-1 text-xs font-semibold tracking-wide hover:underline"
      @click.stop
    >
      {{ job.companyName }}
    </NuxtLink>
    <p v-else class="text-primary-500 mb-1 text-xs font-semibold tracking-wide">{{ job.companyName }}</p>

    <!-- Title -->
    <h3 class="mb-3 line-clamp-2 text-base leading-snug font-bold text-gray-900">{{ job.jobTitle }}</h3>

    <!-- Image -->
    <div class="relative mb-4 h-36 w-full flex-shrink-0 overflow-hidden rounded-xl">
      <img :src="job.image" :alt="job.jobTitle" class="h-full w-full object-cover" />
    </div>

    <!-- Description -->
    <p class="mb-4 line-clamp-3 text-[13px] leading-relaxed text-ellipsis text-gray-600">
      {{ job.description }}
    </p>

    <!-- Attributes -->
    <div class="mb-4 grid grid-cols-[80px_minmax(0,1fr)] items-start gap-x-2 gap-y-2 text-[12px]">
      <!-- Japanese Level -->
      <span class="text-primary-500 leading-snug font-semibold">{{ $t('home.job_card.japanese_level') }}</span>
      <span class="font-regular truncate leading-snug text-gray-800 capitalize">
        <template v-if="job.japaneseLevelMin === job.japaneseLevelMax">{{ job.japaneseLevelMin }}</template>
        <template v-else>{{ job.japaneseLevelMin }} - {{ job.japaneseLevelMax }}</template>
      </span>

      <!-- Working Hour -->
      <span class="text-primary-500 leading-snug font-semibold">{{ $t('home.job_card.working_hour') }}</span>
      <div class="font-regular truncate leading-snug text-gray-800">
        <span v-for="(hour, index) in job.workingHour" :key="hour">
          {{ hour }}<span v-if="index !== job.workingHour.length - 1">, </span>
        </span>
      </div>

      <!-- Required Skill -->
      <span class="text-primary-500 leading-snug font-semibold">{{ $t('home.job_card.required_skill') }}</span>
      <span class="font-regular truncate leading-snug text-gray-800" :title="job.requiredSkill">{{
        job.requiredSkill || '-'
      }}</span>

      <!-- Preferred Skill -->
      <span class="text-primary-500 leading-snug font-semibold">{{ $t('home.job_card.preferred_skill') }}</span>
      <span class="font-regular truncate leading-snug text-gray-800" :title="job.preferredSkills">{{
        job.preferredSkills || '-'
      }}</span>
    </div>

    <!-- Salary and Location -->
    <div class="mt-auto mb-6 grid grid-cols-2 gap-2">
      <div class="flex flex-col items-start gap-1">
        <span class="text-primary-500 text-[12px] font-semibold">{{ $t('home.job_card.salary') }}</span>
        <span class="font-regular text-[12px] text-gray-900">{{ job.salary }}</span>
      </div>
      <div class="flex flex-col items-start gap-1">
        <span class="text-primary-500 text-[12px] font-semibold">{{ $t('home.job_card.location') }}</span>
        <span class="font-regular line-clamp-1 text-[12px] text-gray-900">{{ job.location }}</span>
      </div>
    </div>

    <!-- Actions -->
    <div class="mt-auto flex items-center justify-between gap-3">
      <button
        class="bg-primary-500 hover:bg-primary-600 flex-1 cursor-pointer rounded-full px-6 py-3 text-center text-sm font-bold text-white transition-colors"
        @click="handleApplyNow"
      >
        {{ $t('home.job_card.apply_now') }}
      </button>

      <button
        :class="[
          'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border transition-colors',
          isBookmarked
            ? 'bg-primary-50 border-primary-200 text-primary-500'
            : 'border-gray-400 text-gray-500 hover:bg-gray-50 hover:text-gray-800',
        ]"
        :aria-label="isBookmarked ? $t('home.job_card.remove_bookmark') : $t('home.job_card.add_bookmark')"
        @click="handleBookmark"
      >
        <IconBookmark class="h-6 w-6" :class="{ 'fill-current': isBookmarked }" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
