<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useAuthStore } from '~/stores/auth';
import { JobApplicationService } from '~/services/jobApplication';
import { getImageUrl } from '~/composables/useSupabase';
import type { JobApplicationStatus } from '~/types/jobApplication';

const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

const { t, locale } = useI18n();

definePageMeta({
  breadcrumbs: [
    { label: 'header.home', link: '/' },
    { label: 'header.applied_jobs', link: '/applied-job' },
  ],
});

const loading = ref(true);
const appliedJobs = ref<
  {
    id: string;
    applicationId: string;
    image: string;
    company: string;
    companyId?: string;
    title: string;
    description: string;
    salary: string;
    location: string;
    status: JobApplicationStatus;
    appliedAt: string;
  }[]
>([]);

const searchQuery = ref('');
const currentPage = ref(1);
const perPage = 5;

let jobApplicationService: JobApplicationService | null = null;

// Currency formatter
const currencyFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0,
});

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) return null;
  return currencyFormatter.format(value);
};

const formatSalaryLabel = (start?: number | null, end?: number | null) => {
  const startLabel = formatCurrency(start);
  const endLabel = formatCurrency(end);
  if (startLabel && endLabel) return `${startLabel} - ${endLabel}`;
  if (startLabel) return t('job_portal.labels.salary_from', { start: startLabel });
  if (endLabel) return t('job_portal.labels.salary_up_to', { end: endLabel });
  return t('job_portal.labels.salary_not_disclosed');
};

const fetchAppliedJobs = async () => {
  if (!user.value?.id) {
    loading.value = false;
    return;
  }

  loading.value = true;
  try {
    if (!jobApplicationService) {
      jobApplicationService = new JobApplicationService();
    }

    const applications = await jobApplicationService.getUserApplicationsWithJobDetails(
      user.value.id as string,
      locale.value,
    );

    appliedJobs.value = applications
      .filter((app) => app.job_postings !== null)
      .map((app) => {
        const job = app.job_postings!;
        const locationParts = [job.city, job.prefecture].filter(Boolean);
        const description = job.job_description?.trim() || t('job_portal.labels.fallback_description');
        const image = job.job_photos?.[0]?.image
          ? getImageUrl(job.job_photos[0].image)
          : job.companies?.company_logo
            ? getImageUrl(job.companies.company_logo)
            : '/images/hero-news.svg';

        return {
          id: job.id,
          applicationId: app.id,
          title: job.job_title || t('job_portal.labels.fallback_title'),
          company: job.companies?.company_name || t('job_portal.labels.fallback_company'),
          companyId: job.companies?.id || undefined,
          location: locationParts.join(', ') || t('job_portal.labels.fallback_location'),
          description,
          image,
          salary: formatSalaryLabel(job.salary_start, job.salary_end),
          status: app.status,
          appliedAt: app.created_at,
        };
      });
  } catch (error) {
    console.error('Error fetching applied jobs:', error);
  } finally {
    loading.value = false;
  }
};

watch(locale, () => {
  fetchAppliedJobs();
});

onMounted(async () => {
  await fetchAppliedJobs();
});

const filteredJobs = computed(() => {
  if (!searchQuery.value.trim()) return appliedJobs.value;
  const query = searchQuery.value.toLowerCase();
  return appliedJobs.value.filter((job) => job.title.toLowerCase().includes(query));
});

const totalJobs = computed(() => filteredJobs.value.length);
const totalPages = computed(() => Math.ceil(totalJobs.value / perPage));

const paginatedJobs = computed(() => {
  const start = (currentPage.value - 1) * perPage;
  const end = start + perPage;
  return filteredJobs.value.slice(start, end);
});

// Reset to page 1 when search query changes
watch(searchQuery, () => {
  currentPage.value = 1;
});

const handlePageChange = (page: number) => {
  currentPage.value = page;
};
</script>

<template>
  <div class="min-h-screen bg-neutral-50">
    <!-- Breadcrumbs -->
    <div class="relative z-20 container mx-auto max-w-[1241px] px-4 py-6">
      <GlobalBreadcrumbs class="mb-6" />
    </div>

    <!-- Banner Section -->
    <div class="relative z-10 w-full">
      <!-- Mobile Banner -->
      <div class="relative sm:hidden">
        <img
          src="/images/banner-company-detail-mobile.svg"
          :alt="t('applied_job.hero_title')"
          class="w-full object-cover"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-3xl font-bold text-white drop-shadow-lg">{{ t('applied_job.hero_title') }}</h1>
        </div>
      </div>
      <!-- Desktop Banner -->
      <div class="relative hidden sm:block">
        <img
          src="/images/banner-company-detail-pc.svg"
          :alt="t('applied_job.hero_title')"
          class="w-full"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-4xl font-bold text-white drop-shadow-lg lg:text-5xl">
            {{ t('applied_job.hero_title') }}
          </h1>
        </div>
      </div>
    </div>

    <!-- Content Section -->
    <div class="container mx-auto max-w-[1241px] px-4 py-8">
      <!-- Loading State -->
      <div v-if="loading" class="flex justify-center py-16">
        <div class="border-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-transparent"></div>
      </div>

      <!-- Empty State -->
      <PagesAppliedJobEmpty v-else-if="appliedJobs.length === 0" />

      <!-- Jobs List -->
      <div v-else class="rounded-2xl bg-white p-6 shadow-sm">
        <!-- Job Cards Grid -->
        <div class="mt-6 grid grid-cols-1 gap-6">
          <PagesAppliedJobCard v-for="job in paginatedJobs" :key="job.applicationId" :job="job" />
        </div>

        <!-- No Search Results -->
        <div v-if="filteredJobs.length === 0 && searchQuery" class="mt-6 p-8 text-center">
          <p class="text-gray-500">{{ t('applied_job.no_results', { query: searchQuery }) }}</p>
        </div>

        <!-- Pagination -->
        <div class="mt-8 flex items-center justify-center">
          <GlobalCustomPaginator :total-records="totalJobs" :rows="perPage" @page="handlePageChange" />
        </div>
      </div>
    </div>
  </div>
</template>
