<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useJobStore } from '@/stores/job';
import { useAuthStore } from '@/stores/auth';
import { mapJobDetailToComponent } from '@/utils/jobDetailMapper';
import { getImageUrl } from '~/composables/useSupabase';
import { JobApplicationService, type ApplicationFiles } from '~/services/jobApplication';
import type { JobApplication, JobApplicationStatus } from '~/types/jobApplication';

const route = useRoute();
const jobId = computed(() => route.params.id as string);
const jobStore = useJobStore();
const authStore = useAuthStore();

// Lazily instantiate service to avoid composable context issues
let jobApplicationService: JobApplicationService | null = null;
const getService = () => {
  if (!jobApplicationService) {
    jobApplicationService = new JobApplicationService();
  }
  return jobApplicationService;
};

// Check if user is authenticated
const { isAuthenticated, user } = storeToRefs(authStore);

definePageMeta({
  breadcrumbs: [{ label: 'Home', link: '/' }, { label: 'Job', link: '/job' }, { label: 'Apply Job' }],
});

// Step keys for UI display
type StepKey =
  | 'apply'
  | 'hr_interview'
  | 'user_interview'
  | 'price_offering'
  | 'document_preparation'
  | 'document_review'
  | 'document_rejected'
  | 'goto_japan';

// Map database status to UI step key
const mapStatusToStep = (status: JobApplicationStatus | null): StepKey => {
  if (!status) return 'apply';

  const statusMap: Record<JobApplicationStatus, StepKey> = {
    waiting_for_review: 'apply',
    review_rejected: 'apply',
    coordinator_interview_schedule: 'hr_interview',
    coordinator_interview_scheduled: 'hr_interview',
    coordinator_interview_result: 'hr_interview',
    coordinator_interview_rejected: 'hr_interview',
    company_interview: 'user_interview',
    company_interview_scheduled: 'user_interview',
    company_interview_rejected: 'user_interview',
    offer_price: 'price_offering',
    upload_document: 'document_preparation',
    document_review: 'document_review',
    document_rejected: 'document_rejected',
    goto_japan: 'goto_japan',
  };

  return statusMap[status] || 'apply';
};

const { t, locale } = useI18n();

// Fetch job detail and application data
const loading = ref(true);
const error = ref<string | null>(null);
const submitting = ref(false);
const application = ref<JobApplication | null>(null);
const applicationFiles = ref<ApplicationFiles | null>(null);
const isInitialized = ref(false);

// Current application step (derived from database status)
const currentStep = computed<StepKey>(() => {
  if (!application.value) return 'apply';
  const step = mapStatusToStep(application.value.status);
  console.log('[ApplyJob] application.status:', application.value.status, '-> currentStep:', step);
  return step;
});

// Rejected status for progress map
type RejectedStatus =
  | 'review_rejected'
  | 'hr_interview_rejected'
  | 'user_interview_rejected'
  | 'document_rejected'
  | null;
const rejectedStatus = computed<RejectedStatus>(() => {
  const status = application.value?.status;
  if (status === 'review_rejected') return 'review_rejected';
  if (status === 'coordinator_interview_rejected') return 'hr_interview_rejected';
  if (status === 'company_interview_rejected') return 'user_interview_rejected';
  if (status === 'document_rejected') return 'document_rejected';
  return null;
});

const fetchJobData = async () => {
  if (!jobId.value) {
    error.value = t('job_portal.detail.loading_error');
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = null;
  try {
    // Fetch job detail
    await jobStore.fetchJobDetail(jobId.value, locale.value);

    // Fetch existing application if user is logged in
    console.log('[ApplyJob] user.value?.id:', user.value?.id);
    if (user.value?.id) {
      const service = getService();
      console.log('[ApplyJob] Fetching application for jobId:', jobId.value, 'userId:', user.value.id);
      application.value = await service.getApplication(jobId.value, user.value.id as string);
      console.log('[ApplyJob] application.value:', JSON.stringify(application.value));

      // Fetch existing application files if application exists
      if (application.value) {
        applicationFiles.value = await service.getApplicationFiles(application.value.id);
      }
    } else {
      console.log('[ApplyJob] User not logged in, skipping application fetch');
    }
  } catch (err) {
    console.error('[ApplyJob] Error fetching data:', err);
    error.value =
      err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || t('job_portal.detail.loading_error');
  } finally {
    loading.value = false;
    isInitialized.value = true;
  }
};

const { checkEligibility } = useJobApplicationGuard();

// Initialize on mount to ensure proper Nuxt context
onMounted(async () => {
  // Redirect to home if not authenticated
  if (!isAuthenticated.value) {
    await navigateTo('/');
    return;
  }

  // Check eligibility: user must have complete profile & CV
  const eligibility = await checkEligibility(jobId.value);
  if (!eligibility.isProfileComplete || !eligibility.hasCv) {
    await navigateTo(`/job/${jobId.value}`);
    return;
  }

  await fetchJobData();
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

// Map job detail from store to component format
const jobDetail = computed(() => {
  if (!jobStore.jobDetail) {
    return null;
  }
  return mapJobDetailToComponent(t, jobStore.jobDetail);
});

// Get company logo URL
const companyLogo = computed(() => {
  if (jobStore.jobDetail?.companies?.company_logo) {
    return getImageUrl(jobStore.jobDetail.companies.company_logo);
  }
  return '/images/no-data.svg';
});

// Get company name
const companyName = computed(() => {
  return jobStore.jobDetail?.companies?.company_name || t('job_portal.labels.fallback_company');
});

// Update breadcrumbs with job title
watch(
  () => [jobDetail.value?.title, t],
  ([title]) => {
    route.meta.breadcrumbs = [
      { label: 'footer.home', link: '/' },
      { label: 'header.job_portal', link: '/job' },
      { label: (title as string) ?? 'job_portal.detail.loading' },
    ];
  },
  { immediate: true },
);

// Store scheduled interview data
const scheduledInterview = ref<{ date: Date; time: string } | null>(null);

// Handle form submit - Create new application with files
const handleFormSubmit = async (formData: FormData) => {
  if (!user.value?.id || !jobId.value) {
    error.value = t('common.error.login_required');
    return;
  }

  submitting.value = true;
  try {
    // Get files from FormData
    const cvFile = formData.get('cv') as File | null;
    const cvOption = formData.get('cvOption') as 'upload' | 'generate' | 'existing';
    const generatedCvPath = formData.get('generatedCvPath') as string | null;
    const diplomaFile = formData.get('diploma') as File | null;
    const languageFile = formData.get('language') as File | null;
    const sswFile = formData.get('ssw') as File | null;
    const visaFile = formData.get('visa') as File | null;
    const visaExpiryDate = formData.get('visaExpiryDate') as string | null;

    // Create application with files upload
    const result = await getService().applyForJobWithFiles({
      jobId: jobId.value,
      userId: user.value.id as string,
      cvFile,
      cvOption,
      generatedCvPath,
      diplomaFile,
      languageFile,
      sswFile,
      visaFile,
      visaExpiryDate,
    });

    application.value = result.application;
  } catch (err) {
    error.value = err instanceof Error ? err.message : t('common.error.failed');
  } finally {
    submitting.value = false;
  }
};

const handleScheduleSubmit = async (data: { date: Date; time: string }) => {
  if (!user.value?.id || !application.value?.id) {
    error.value = t('common.error.session_expired');
    return;
  }

  submitting.value = true;
  try {
    // Format date as YYYY-MM-DD
    const year = data.date.getFullYear();
    const month = String(data.date.getMonth() + 1).padStart(2, '0');
    const day = String(data.date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    // Format time as HH:mm:00 (database expects HH:mm:ss)
    const formattedTime = `${data.time}:00`;

    // Call service to assign interview
    const result = await getService().assignInterviewReservation({
      userId: user.value.id as string,
      applicationId: application.value.id,
      date: formattedDate,
      startTime: formattedTime,
    });

    // Update application state
    application.value = result;
    scheduledInterview.value = data;
  } catch (err) {
    error.value = err instanceof Error ? err.message : t('common.error.failed');
    console.error('[ApplyJobIndex] Error scheduling interview:', err);
  } finally {
    submitting.value = false;
  }
};

const handleOfferingTrainingSubmit = (file: File) => {
  console.log('Offering Training - Proof of Payment:', file);

  // TODO: Implement actual offering training functionality (API call)
};

const handleDocumentPreparationSubmit = async (_data?: Record<string, File | string | null>) => {
  if (!user.value?.id || !jobId.value) {
    error.value = t('common.error.login_required');
    return;
  }

  submitting.value = true;
  try {
    const result = await getService().uploadDocumentPreparation({
      jobId: jobId.value,
      userId: user.value.id as string,
    });

    // Update application state to reflect new status
    application.value = result.application;
    applicationFiles.value = result.applicationFiles;
  } catch (err) {
    error.value = err instanceof Error ? err.message : t('common.error.failed');
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div :key="$route.fullPath" class="apply-job-page min-h-screen bg-neutral-50">
    <!-- Breadcrumbs -->
    <div class="container mx-auto max-w-[1241px] px-4 py-6">
      <GlobalBreadcrumbs class="mb-6" :custom-last-label="jobDetail?.title" />
    </div>

    <!-- Loading State -->
    <div v-if="!isInitialized || loading" class="container mx-auto max-w-[1241px] px-4">
      <div class="flex items-center justify-center py-20">
        <div class="text-center">
          <div
            class="border-primary-500 mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"
          ></div>
          <p class="text-gray-600">{{ $t('apply_job.loading') }}</p>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="container mx-auto max-w-[1241px] px-4">
      <div class="rounded-2xl bg-red-50 p-8 text-center">
        <p class="text-lg font-semibold text-red-600">{{ error }}</p>
        <PButton
          :label="$t('apply_job.back_to_job')"
          to="/job"
          class="bg-primary-500 hover:bg-primary-600 mt-4 text-white"
        />
      </div>
    </div>

    <!-- Main Content -->
    <template v-else-if="jobDetail">
      <!-- Banner Section -->
      <div class="banner-section w-full">
        <!-- Mobile Banner -->
        <img
          src="/images/banner-company-detail-mobile.svg"
          alt="Company Banner"
          class="w-full object-cover object-right sm:hidden"
          preload
        />
        <!-- Desktop Banner -->
        <img
          src="/images/banner-company-detail-pc.svg"
          alt="Company Banner"
          class="hidden w-full sm:block"
          preload
        />
      </div>

      <!-- Logo and Job Info Card Section -->
      <div class="container mx-auto max-w-[1241px] px-4">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
          <!-- Logo -->
          <div class="-mt-16 lg:-mt-52">
            <div
              class="company-logo flex h-32 w-32 items-center justify-center overflow-hidden border border-gray-100 bg-white shadow-lg lg:h-72 lg:w-72"
            >
              <img :src="companyLogo" :alt="companyName" class="h-full w-full object-contain p-2" />
            </div>
          </div>
          <!-- Job Info (Desktop Only - Text Only, White Color) -->
          <div class="hidden min-w-[600px] lg:-mt-44 lg:block">
            <!-- Header -->
            <div class="mb-4 flex items-center justify-between gap-4 border-b border-white/20 pb-4">
              <p class="text-lg font-thin text-white">{{ $t('apply_job.apply_for') }}</p>
              <NuxtLink
                :to="`/job/${jobId}`"
                class="flex items-center gap-2 text-sm font-medium text-white/80 hover:text-white"
              >
                {{ $t('apply_job.view_detail') }}
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke-width="1.5" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 16l4-4-4-4M8 12h8" />
                </svg>
              </NuxtLink>
            </div>

            <div class="space-y-2">
              <div class="flex items-center gap-3">
                <p class="text-xl text-white">{{ jobDetail.title }}</p>
                <div class="h-2 w-2 rounded-full bg-white"></div>
                <p class="text-sm text-white/80">{{ companyName }}</p>
              </div>

              <div class="mt-4 flex flex-wrap gap-8">
                <div>
                  <p class="text-sm text-white/70">{{ $t('apply_job.salary') }}</p>
                  <p class="text-white">{{ jobDetail.salary || '-' }}</p>
                </div>
                <div>
                  <p class="text-sm text-white/70">{{ $t('apply_job.location') }}</p>
                  <p class="text-white">{{ jobDetail.location || '-' }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Apply For Card -->
      <div class="container mx-auto max-w-[1241px] px-4 py-6">
        <PagesJobPortalApplyJobCard
          :job-id="jobId"
          :company-name="companyName"
          :job-title="jobDetail.title"
          :salary="jobDetail.salary"
          :location="jobDetail.location"
        />
      </div>

      <!-- Progress Map with Content Slots -->
      <div class="container mx-auto max-w-[1241px] px-4 pb-6">
        <PagesJobPortalApplyJobProgressMap
          :current-step="currentStep"
          :rejected-status="rejectedStatus"
          :admin-note="application?.note"
        >
          <!-- Step: Apply (covers no-application, waiting_for_review, review_rejected) -->
          <template #apply>
            <!-- Rejected at review stage -->
            <PagesJobPortalApplyJobWaitingResult
              v-if="application?.status === 'review_rejected'"
              is-rejected
              :title="$t('apply_job.waiting_result.rejected_title')"
            />
            <!-- Waiting for Kakehashi Admin Review -->
            <PagesJobPortalApplyJobWaitingResult
              v-else-if="application?.status === 'waiting_for_review'"
              :title="$t('apply_job.waiting_result.waiting_title')"
            />
            <!-- No application yet: show apply form -->
            <div v-else class="mx-auto max-w-[860px] pb-8">
              <div class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                <PagesJobPortalApplyJobForm :submitting="submitting" @submit="handleFormSubmit" />
              </div>
            </div>
          </template>

          <!-- Step: HR Interview -->
          <template #hr_interview>
            <!-- Rejected at Kakehashi interview stage -->
            <PagesJobPortalApplyJobInterviewResult
              v-if="application?.status === 'coordinator_interview_rejected'"
              is-rejected
            />
            <!-- Scheduling Interview (Admin makes schedule, candidate waits) -->
            <PagesJobPortalApplyJobWaitingResult
              v-else-if="application?.status === 'coordinator_interview_schedule'"
              :title="$t('apply_job.waiting_result.waiting_schedule_title', 'Waiting for Interview Schedule')"
              :description="
                $t(
                  'apply_job.waiting_result.waiting_schedule_desc',
                  'Our admin is arranging your interview schedule. We will update the date, time, and meeting link here shortly.',
                )
              "
            />
            <!-- Interview With Kakehashi: displays scheduled date, time and meeting link -->
            <PagesJobPortalApplyJobInterviewConfirmation
              v-else-if="application?.status === 'coordinator_interview_scheduled' && application"
              :application-id="application.id"
            />
            <!-- Waiting for Interview Result (coordinator_interview_result) -->
            <PagesJobPortalApplyJobInterviewResult v-else />
          </template>

          <!-- Step: User Interview -->
          <template #user_interview>
            <PagesJobPortalApplyJobWaitingResult
              v-if="application?.status === 'company_interview_rejected'"
              is-rejected
            />
            <PagesJobPortalApplyJobWaitingResult
              v-else-if="application?.status === 'company_interview'"
              :title="t('apply_job.interview_company.waiting_title')"
              :description="t('apply_job.interview_company.waiting_description')"
            />
            <PagesJobPortalApplyJobInterviewCompany v-else-if="application" :application-id="application.id" />
          </template>

          <template #price_offering>
            <PagesJobPortalApplyJobOfferPrice
              v-if="application"
              :application="application"
              @refresh-application="fetchJobData"
            />
          </template>

          <!-- Step: Document Preparation (includes review and rejection states) -->
          <template #document_preparation>
            <PagesJobPortalApplyJobDocumentPreparation
              v-if="currentStep === 'document_preparation'"
              :existing-files="applicationFiles"
              :submitting="submitting"
              @submit="handleDocumentPreparationSubmit"
            />
            <PagesJobPortalApplyJobDocumentReviewStatus v-else-if="currentStep === 'document_review'" />
            <PagesJobPortalApplyJobDocumentRejected
              v-else-if="currentStep === 'document_rejected'"
              :existing-files="applicationFiles"
              :submitting="submitting"
              :note="application?.note"
              @submit="handleDocumentPreparationSubmit"
            />
          </template>

          <!-- Step: Go To Japan -->
          <template #goto_japan>
            <PagesJobPortalApplyJobGoToJapan />
          </template>
        </PagesJobPortalApplyJobProgressMap>
      </div>
    </template>
  </div>
</template>

<style scoped>
.apply-job-page {
  min-height: calc(100vh - 200px);
}
</style>
