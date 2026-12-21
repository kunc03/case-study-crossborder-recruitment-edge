<script setup lang="ts">
import type { Job } from '~/types/job';
import type { JobCardData } from '~/utils/jobMapper';
import { mapJobToCardData } from '~/utils/jobMapper';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';

const landingPageStore = useLandingPageStore();
const settings = computed(() => landingPageStore.landingPage);

const authStore = useAuthStore();
const jobStore = useJobStore();
const { recommendedJobs, loading } = storeToRefs(jobStore);
const { isAuthenticated, user } = storeToRefs(authStore);

const currentPage = ref(1);
const itemsPerPage = 8;
const totalRecords = computed(() => recommendedJobs.value.length);

const jobs = computed<JobCardData[]>(() => {
  return recommendedJobs.value.map(mapJobToCardData);
});

const paginatedJobs = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return jobs.value.slice(start, end);
});

const isJobBookmarked = (jobId: number | undefined) => {
  if (!jobId) return false;
  return jobStore.isJobArchived(jobId.toString());
};

onMounted(async () => {
  // Fetch archived jobs if user is authenticated
  if (isAuthenticated.value && user.value?.id) {
    await jobStore.fetchArchivedJobs(user.value.id as string);
  }
});

const router = useRouter();

function handleShare(job: JobCardData) {
  // Handle share functionality
  console.log('Share job:', job);
}

async function handleBookmark(job: JobCardData) {
  if (!isAuthenticated.value) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  const userId = user.value?.id as string;
  if (job.id && userId) {
    await jobStore.toggleArchiveJob(job.id.toString(), userId);
  }
}

function handleApplyNow(job: JobCardData) {
  // Navigate to job detail page
  router.push(`/job/${job.id}`);
}
</script>

<template>
  <div class="bg-white py-8 md:py-16">
    <div class="mx-auto w-full max-w-[1241px] px-4">
      <!-- Header -->
      <div class="mb-4">
        <div class="flex items-center justify-between">
          <h2
            class="text-2xl font-bold text-neutral-900 md:text-4xl"
            v-html="settings?.top_picks_title || $t('home.job_list.title')"
          ></h2>
          <NuxtLink
            to="/job"
            class="hover:text-primary-500 text-primary-500 flex items-center gap-2 text-neutral-300 transition-colors"
          >
            <span class="text-sm md:text-base">{{ $t('home.job_list.see_all') }}</span>
            <IconArrowRight class="h-5 w-5" />
          </NuxtLink>
        </div>
        <div
          v-if="settings?.top_picks_subtitle"
          class="mt-2 text-sm font-medium text-gray-700 md:text-base"
          v-html="settings?.top_picks_subtitle"
        ></div>
      </div>

      <!-- Job Cards -->
      <ClientOnly>
        <div v-if="loading" class="mb-8 flex justify-center py-8">
          <p class="text-neutral-500">{{ $t('home.job_list.loading') }}</p>
        </div>
        <div v-else-if="paginatedJobs.length === 0" class="mb-8 flex justify-center py-8">
          <p class="text-neutral-500">{{ $t('home.job_list.no_jobs') }}</p>
        </div>
        <div v-else class="mb-8 gap-8 space-y-6 md:grid md:grid-cols-4 md:space-y-0">
          <GlobalJobCard
            v-for="job in paginatedJobs"
            :key="job.id"
            :job="job"
            :is-bookmarked="isJobBookmarked(job.id)"
            @share="handleShare"
            @bookmark="handleBookmark"
            @apply="handleApplyNow"
          />
        </div>
        <template #fallback>
          <div class="mb-8 flex justify-center py-8">
            <p class="text-neutral-500">{{ $t('home.job_list.loading') }}</p>
          </div>
        </template>
      </ClientOnly>

      <!-- Show More -->
      <div class="flex justify-center">
        <NuxtLink
          to="/job"
          class="hover:border-primary-500 hover:text-primary-500 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-8 py-3 text-sm font-semibold text-neutral-600 transition-all md:text-base"
        >
          {{ $t('home.job_list.show_more', { count: Math.max(0, totalRecords) }) }}
          <IconArrowRight class="h-4 w-4 md:h-5 md:w-5" />
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
