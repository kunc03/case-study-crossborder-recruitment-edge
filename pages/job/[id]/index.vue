<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useJobStore } from '@/stores/job';
import { mapJobDetailToComponent } from '@/utils/jobDetailMapper';
import { PAGE } from '~/types/auth';
import { useJobApplicationGuard } from '~/composables/useJobApplicationGuard';
import type { Job } from '~/types/job';

const route = useRoute();
const jobId = computed(() => route.params.id as string);
const jobStore = useJobStore();
const authStore = useAuthStore();
const { isAuthenticated } = storeToRefs(authStore);
const { checkEligibility, checking: checkingEligibility } = useJobApplicationGuard();
const supabase = useSupabase();

const showProfileModal = ref(false);
const missingProfileFields = ref<string[]>([]);

const { t, locale } = useI18n();

const applyNow = async () => {
  if (!isAuthenticated.value) {
    // On mobile, navigate to login page instead of showing modal
    if (window.innerWidth < 1024) {
      navigateTo('/login');
    } else {
      authStore.showModal(PAGE.LOGIN);
    }
    return;
  }

  const eligibility = await checkEligibility(jobId.value);
  if (!eligibility.isProfileComplete || !eligibility.hasCv) {
    missingProfileFields.value = eligibility.missingFields || [];
    showProfileModal.value = true;
    return;
  }

  // Navigate to application page
  navigateTo(`/job/${jobId.value}/apply-job`);
};

definePageMeta({
  breadcrumbs: [
    { label: 'Home', link: '/' },
    { label: 'Job', link: '/job' },
    { label: 'Job Detail', link: undefined },
  ],
});

// Handle auth callback from Google OAuth
// ... (lines 49-69)
onMounted(async () => {
  if (window.location.hash) {
    const hash = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');

    if (accessToken && refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (!error && data.session) {
        authStore.setSession(data.session);
      }

      // Clean up URL hash
      history.replaceState(null, '', window.location.pathname);
    }
  }
});

// Fetch job detail
const loading = ref(true);
const error = ref<string | null>(null);

const fetchJobData = async (lang?: string) => {
  loading.value = true;
  error.value = null;
  try {
    await jobStore.fetchJobDetail(jobId.value, lang);
    await jobStore.fetchRecommendedJobs(lang);
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || t('job_portal.detail.loading_error');
  } finally {
    loading.value = false;
  }
};

// Initial fetch
await fetchJobData(locale.value);

// Watch for locale changes
watch(locale, async (newLang) => {
  await fetchJobData(newLang);
});

// Watch for route changes to refetch data
watch(
  () => route.params.id,
  async (newId) => {
    if (newId) {
      await fetchJobData();
    }
  },
);

// Map recommended jobs to card format
interface RecommendedJob {
  id: string;
  image: string;
  company: string;
  companyId?: string;
  title: string;
  description: string;
  salary: string;
  location: string;
}

const recommendedJobs = computed<RecommendedJob[]>(() => {
  const formatter = new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  });

  return jobStore.recommendedJobs.slice(0, 4).map((job: Job) => ({
    id: job.id?.toString() || '',
    image:
      job.job_photos?.[0]?.image || '/images/hero-news.svg',
    company: job.companies?.company_name || t('job_portal.labels.fallback_company'),
    companyId: job.companies?.id || undefined,
    title: job.job_title || t('job_portal.labels.fallback_title'),
    description: job.job_description || t('job_portal.labels.fallback_description'),
    salary:
      job.salary_start && job.salary_end
        ? t('job_portal.labels.salary_range', {
            start: formatter.format(job.salary_start),
            end: formatter.format(job.salary_end),
          })
        : job.salary_start
          ? t('job_portal.labels.salary_from', { start: formatter.format(job.salary_start) })
          : job.salary_end
            ? t('job_portal.labels.salary_up_to', { end: formatter.format(job.salary_end) })
            : t('job_portal.labels.salary_not_disclosed'),
    location:
      `${job.companies?.city || job.company_branches?.city || ''}, ${job.companies?.prefecture || job.company_branches?.prefecture || ''}`.trim() ||
      t('job_portal.labels.fallback_location'),
  }));
});

// Map job detail from store to component format
const jobDetail = computed(() => {
  if (!jobStore.jobDetail) {
    return null;
  }
  return mapJobDetailToComponent(t, jobStore.jobDetail);
});

watch(
  () => [jobDetail.value?.title, t],
  ([title]) => {
    route.meta.breadcrumbs = [
      { label: 'header.home', link: '/' },
      { label: 'header.job_portal', link: '/job' },
      { label: (title as string) ?? 'header.job_portal' },
    ];
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <div class="job-detail-page bg-white">
      <div class="container mx-auto max-w-[1241px] px-4 py-6">
        <!-- Breadcrumbs -->
        <GlobalBreadcrumbs class="mb-6" />

        <!-- Loading State -->
        <div v-if="loading" class="flex items-center justify-center py-20">
          <div class="text-center">
            <div
              class="border-primary-500 mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"
            ></div>
            <p class="text-gray-600">{{ $t('job_portal.detail.loading') }}</p>
          </div>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="rounded-2xl bg-red-50 p-8 text-center">
          <p class="text-lg font-semibold text-red-600">{{ error }}</p>
          <PButton
            :label="$t('job_portal.detail.back_to_job')"
            to="/job"
            class="bg-primary-500 hover:bg-primary-600 mt-4 text-white"
          />
        </div>

        <!-- Main Content -->
        <div v-else-if="jobDetail" class="space-y-6">
          <!-- Job Title & Actions -->
          <PagesJobPortalJobDetailHeader
            :job="jobDetail"
            :gallery-count="jobDetail.gallery.length"
            :company-logo="jobDetail.companyInfo.logo"
            :gallery-images="jobDetail.gallery"
            @apply="applyNow"
          />

          <!-- Content + Sidebar Grid (Desktop) -->
          <div class="flex flex-col gap-6 lg:flex-row lg:gap-8">
            <!-- Left Content Column -->
            <div class="flex-1 space-y-6">
              <!-- Job Overview -->
              <PagesJobPortalJobDetailOverview :job="jobDetail" />

              <!-- Job Info (Tags & Description) -->
              <PagesJobPortalJobDetailInfo
                v-if="jobDetail.detailSections?.length"
                :detail-sections="jobDetail.detailSections"
              />

              <!-- Talent Requirements -->
              <PagesJobPortalJobDetailTalent v-if="jobDetail.talentSection" :talent="jobDetail.talentSection" />

              <!-- Working Condition -->
              <PagesJobPortalJobDetailWorkingCondition
                v-if="jobDetail.workingCondition"
                :condition="jobDetail.workingCondition"
              />

              <!-- Gallery -->
              <PagesJobPortalJobDetailGallery :images="jobDetail.gallery" />

              <!-- Company Video -->
              <PagesJobPortalJobDetailVideo
                v-if="jobDetail.companyInfo.videoUrl"
                :video-url="jobDetail.companyInfo.videoUrl"
              />

              <!-- Company Info -->
              <PagesJobPortalJobDetailCompany :company="jobDetail.companyInfo" />
            </div>

            <!-- Right Sidebar Column (Desktop only) -->
            <div class="lg:w-[340px]">
              <PagesJobPortalJobDetailSidebar :job="jobDetail" @apply="applyNow" />
            </div>
          </div>
        </div>

        <!-- Recommended Jobs Section -->
        <div v-if="recommendedJobs.length > 0" class="mt-12">
          <h2 class="mb-6 text-center text-2xl font-bold text-gray-900 md:text-3xl">
            {{ $t('job_portal.detail.recommended_title') }}
          </h2>
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <PagesJobPortalRecommendedJobCard v-for="job in recommendedJobs" :key="job.id" :job="job" />
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Sticky Bottom Bar -->
    <div class="mobile-sticky-bar lg:hidden">
      <div class="mobile-sticky-content">
        <button class="bookmark-btn">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
        </button>
        <button class="apply-now-btn" @click="applyNow">
          <span>{{ $t('job_portal.detail.apply_now') }}</span>
        </button>
      </div>
    </div>

    <!-- Profile Incomplete Modal -->
    <PagesJobPortalProfileIncompleteModal v-model:visible="showProfileModal" :missing-fields="missingProfileFields" />
  </div>
</template>

<style scoped>
.job-detail-page {
  min-height: calc(100vh - 200px);
}

/* Mobile Sticky Bottom Bar */
.mobile-sticky-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #ffffff;
  border-top: 1px solid #e5e7eb;
  padding: 12px 16px;
  z-index: 50;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.08);
}

.mobile-sticky-content {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 100%;
}

.apply-now-btn {
  flex: 1;
  background: var(--p-primary-500);
  color: #ffffff;
  font-weight: 600;
  font-size: 16px;
  padding: 14px 24px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.apply-now-btn:hover {
  background: var(--p-primary-600);
  transform: translateY(-1px);
}

.apply-now-btn:active {
  transform: translateY(0);
}

.bookmark-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  background: #ffffff;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #6b7280;
  flex-shrink: 0;
}

.bookmark-btn:hover {
  border-color: #6366f1;
  color: #6366f1;
  background: #f5f3ff;
}

.bookmark-btn:active {
  transform: scale(0.95);
}
</style>
