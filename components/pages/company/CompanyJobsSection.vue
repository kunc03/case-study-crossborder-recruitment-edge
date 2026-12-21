<script setup lang="ts">
import { JobService } from '~/services/job';
import { getImageUrl } from '~/composables/useSupabase';
import type { Job as JobType } from '~/types/job';

const props = defineProps<{
  companyId: string | null;
}>();

const jobService = new JobService();
const jobs = ref<JobType[]>([]);
const loading = ref(false);
const { locale, t } = useI18n();

const fetchJobs = async () => {
  if (!props.companyId) return;
  loading.value = true;
  try {
    const data = await jobService.getJobsByCompanyId(props.companyId, locale.value);
    jobs.value = data || [];
  } catch (error) {
    console.error('[CompanyJobsSection] Error fetching jobs:', error);
  } finally {
    loading.value = false;
  }
};

watch(locale, (newLang) => {
  fetchJobs();
});

watch(
  () => props.companyId,
  () => {
    fetchJobs();
  },
  { immediate: true },
);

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
  if (startLabel && endLabel) {
    return t('job_portal.labels.salary_range', { start: startLabel, end: endLabel });
  }
  if (startLabel) {
    return t('job_portal.labels.salary_from', { start: startLabel });
  }
  if (endLabel) {
    return t('job_portal.labels.salary_up_to', { end: endLabel });
  }
  return t('job_portal.labels.salary_not_disclosed');
};

const formatWorkingHours = (start?: string | null, end?: string | null) => {
  const format = (value?: string | null) => (value ? value.slice(0, 5) : '');
  const formattedStart = format(start);
  const formattedEnd = format(end);
  if (formattedStart && formattedEnd) {
    return `${formattedStart} - ${formattedEnd}`;
  }
  if (formattedStart) {
    return `${t('job_portal.detail.condition_fields.working_hours')} ${formattedStart}`;
  }
  if (formattedEnd) {
    return `${t('job_portal.detail.condition_fields.working_hours')} ${formattedEnd}`;
  }
  return undefined;
};

const formatPostedDate = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (minutes < 1) return t('job_portal.labels.posted_just_now');
  if (minutes < 60) return t('job_portal.labels.posted_minutes', { count: minutes });
  if (hours < 24) return t('job_portal.labels.posted_hours', { count: hours });
  return t('job_portal.labels.posted_days', { count: days });
};

const combineUniqueTags = (job: JobType) => {
  const tags = [...(job.job_description_tag ?? []), ...(job.work_env_tag ?? []), ...(job.benefits_tag ?? [])];
  return Array.from(new Set(tags));
};

const mapJobToCard = (job: JobType) => {
  const createdAt = job.created_at ? new Date(job.created_at) : new Date();
  const validDate = Number.isNaN(createdAt.getTime()) ? new Date() : createdAt;
  const locationParts = [job.city, job.prefecture].filter(Boolean);
  const description = job.job_description?.trim() || t('job_portal.labels.fallback_description');
  const salaryRangeDescription =
    job.salary_description || job.remarks || job.recruitment_reason || t('job_portal.labels.salary_not_disclosed');
  const talentParts = [job.application_requirement, job.required_skill, job.preferred_skills, job.qualification].filter(
    Boolean,
  );
  const benefitsParts = [job.benefits_description, job.bonus, job.recruitment_reason].filter(Boolean);
  const image = job.job_photos?.[0]?.image
    ? getImageUrl(job.job_photos[0].image)
    : job.companies?.company_logo
      ? getImageUrl(job.companies.company_logo)
      : '/images/hero-news.svg';

  return {
    id: job.id?.toString() ?? '',
    title: job.job_title || t('job_portal.labels.fallback_title'),
    company: job.companies?.company_name || t('job_portal.labels.fallback_company'),
    companyId: job.companies?.id || undefined,
    location: locationParts.join(', ') || t('job_portal.labels.fallback_location'),
    type: job.job_type || job.contract || t('job_portal.labels.fallback_type'),
    salaryLabel: formatSalaryLabel(job.salary_start, job.salary_end),
    postedDate: formatPostedDate(validDate),
    description,
    image,
    tags: combineUniqueTags(job),
    salaryRange: {
      range: formatSalaryLabel(job.salary_start, job.salary_end),
      description: salaryRangeDescription,
    },
    talentWeAreLooking: talentParts.length
      ? {
          title: t('job_portal.detail.sections.talent'),
          description: talentParts.join(' • '),
        }
      : undefined,
    benefits: benefitsParts.length
      ? {
          title: t('job_portal.detail.condition_fields.benefits'),
          description: benefitsParts.join(' • '),
        }
      : undefined,
    workingHours: formatWorkingHours(job.working_hours_start, job.working_hours_end),
  };
};

const mappedJobs = computed(() => jobs.value.map(mapJobToCard));
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center gap-2">
      <svg class="text-primary-500 h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
        <path
          d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"
        />
      </svg>
      <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.jobs_title') }}</p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="space-y-4">
      <div v-for="i in 3" :key="i" class="animate-pulse rounded-xl border border-gray-200 p-6">
        <div class="h-4 w-1/4 rounded bg-gray-200"></div>
        <div class="mt-2 h-6 w-3/4 rounded bg-gray-200"></div>
        <div class="mt-4 h-4 w-1/2 rounded bg-gray-200"></div>
      </div>
    </div>

    <!-- Job List using JobCard component -->
    <div v-else-if="mappedJobs.length > 0" class="space-y-4">
      <PagesJobPortalJobCard v-for="job in mappedJobs" :key="job.id" :job="job" />
    </div>

    <!-- Empty State -->
    <div v-else class="py-8 text-center text-sm text-gray-500">{{ $t('company_detail.no_jobs') }}</div>
  </div>
</template>
