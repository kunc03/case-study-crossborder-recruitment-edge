<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import IconMarker from '@/components/icon/Marker.vue';
import IconBookmark from '@/components/icon/Bookmark.vue';
import IconShare from '@/components/icon/Share.vue';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';
import { useJobStore } from '~/stores/job';

interface Job {
  id: string;
  image: string;
  company: string;
  companyId?: string;
  title: string;
  description: string;
  salary: string;
  location: string;
}

const props = defineProps<{
  job: Job;
}>();

const authStore = useAuthStore();
const jobStore = useJobStore();
const { isAuthenticated, user } = storeToRefs(authStore);

const isBookmarked = computed(() => {
  return jobStore.isJobArchived(props.job.id);
});

const toggleBookmark = async () => {
  if (!isAuthenticated.value) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  const userId = user.value?.id as string;
  if (userId) {
    await jobStore.toggleArchiveJob(props.job.id, userId);
  }
};

const shareJob = () => {
  console.log('Share job:', props.job.id);
};

const applyNow = () => {
  // Navigate to job detail
  navigateTo(`/job/${props.job.id}`);
};

onMounted(async () => {
  // Fetch archived jobs if user is authenticated
  if (isAuthenticated.value && user.value?.id) {
    await jobStore.fetchArchivedJobs(user.value.id as string);
  }
});
</script>

<template>
  <div
    class="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
  >
    <!-- Image -->
    <div class="relative h-40 w-full flex-shrink-0 overflow-hidden">
      <img :src="job.image" :alt="job.title" class="h-full w-full object-contain" />
    </div>

    <!-- Content -->
    <div class="flex flex-1 flex-col p-5">
      <!-- Company -->
      <NuxtLink
        v-if="job.companyId"
        :to="`/company/${job.companyId}`"
        class="text-primary-500 hover:text-primary-600 text-xs font-semibold tracking-wide uppercase hover:underline"
        @click.stop
      >
        {{ job.company }}
      </NuxtLink>
      <p v-else class="text-primary-500 text-xs font-semibold tracking-wide uppercase">{{ job.company }}</p>

      <!-- Title -->
      <h3 class="mt-1 line-clamp-2 text-base font-bold text-gray-900">{{ job.title }}</h3>

      <!-- Description -->
      <p class="mt-2 line-clamp-3 flex-1 border-b border-gray-200 pb-2 text-xs leading-relaxed text-gray-600">
        {{ job.description }}
      </p>

      <!-- Salary & Location -->
      <div class="mt-3 grid grid-cols-2 space-y-1.5">
        <div class="flex flex-col items-start gap-1.5">
          <span class="text-primary-500 text-xs font-medium">{{ $t('job_portal.filter_panel.salary_range') }}</span>
          <p class="font-regular text-sm text-gray-900">{{ job.salary }}</p>
        </div>
        <div class="flex flex-col items-start gap-1.5">
          <span class="text-primary-500 text-xs font-medium">{{ $t('job_portal.filter_panel.place_of_work') }}</span>
          <span class="font-regular text-xs text-gray-700">{{ job.location }}</span>
        </div>
      </div>

      <!-- Actions -->
      <div class="mt-4 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button
            class="hover:bg-primary-50 hover:text-primary-500 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-gray-600 transition"
            aria-label="Share job"
            @click="shareJob"
          >
            <IconShare class="h-7 w-7" />
          </button>

          <button
            :class="[
              'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-colors',
              isBookmarked
                ? 'bg-primary-50 text-primary-500'
                : 'hover:bg-primary-50 hover:text-primary-500 text-gray-600',
            ]"
            :aria-label="isBookmarked ? 'Remove bookmark' : 'Add bookmark'"
            @click="toggleBookmark"
          >
            <IconBookmark class="h-7 w-7" :class="{ 'fill-current': isBookmarked }" />
          </button>
        </div>

        <button
          class="bg-primary-600 hover:bg-primary-700 cursor-pointer rounded-lg px-6 py-3 text-xs font-semibold text-white transition-colors"
          @click="applyNow"
        >
          {{ $t('job_portal.detail.apply_now') }}
        </button>
      </div>
    </div>
  </div>
</template>
