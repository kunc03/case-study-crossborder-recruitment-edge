<script setup lang="ts">
import type { JobCardData } from '~/utils/jobMapper';
import { mapJobToCardData } from '~/utils/jobMapper';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';

const authStore = useAuthStore();
const jobStore = useJobStore();
const { recentJobs, loading } = storeToRefs(jobStore);
const { isAuthenticated, user } = storeToRefs(authStore);

const currentPage = ref(1);
const itemsPerPage = 3;
const totalRecords = computed(() => recentJobs.value.length);

const jobs = computed<JobCardData[]>(() => {
  return recentJobs.value.map(mapJobToCardData);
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

function handlePageChange(page: number) {
  router.push({
    path: '/job',
  });
}

function handleShare(job: JobCardData) {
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
  router.push(`/job/${job.id}`);
}
</script>

<template>
  <div class="bg-white py-8 md:py-16">
    <div class="mx-auto w-full max-w-[1241px] px-4">
      <!-- Header -->
      <div class="mb-8 flex items-center justify-between">
        <h2 class="text-2xl font-bold text-neutral-900 md:text-4xl">Discover the Latest Openings</h2>
        <NuxtLink to="/job" class="text-primary-500 flex items-center gap-2 text-neutral-300 transition-colors">
          <span class="text-sm md:text-base">See All</span>
          <IconArrowRight class="h-5 w-5" />
        </NuxtLink>
      </div>

      <!-- Job Cards -->
      <div v-if="loading" class="mb-8 flex justify-center py-8">
        <p class="text-neutral-500">Loading jobs...</p>
      </div>
      <div v-else-if="paginatedJobs.length === 0" class="mb-8 flex justify-center py-8">
        <p class="text-neutral-500">No jobs available</p>
      </div>
      <div v-else class="mb-8 gap-8 space-y-6 md:grid md:grid-cols-3">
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

      <!-- Pagination -->
      <div class="flex justify-center">
        <GlobalCustomPaginator
          :total-records="totalRecords"
          :rows="itemsPerPage"
          :page-link-size="3"
          @page="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>
