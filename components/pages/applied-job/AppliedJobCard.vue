<script setup lang="ts">
import IconShare from '@/components/icon/Share.vue';
import type { JobApplicationStatus } from '~/types/jobApplication';

interface AppliedJob {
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
}

const props = defineProps<{
  job: AppliedJob;
}>();

const { t, locale } = useI18n();

// Status display configuration
const statusConfig = computed<Record<JobApplicationStatus, { label: string; color: string; bgColor: string }>>(() => ({
  waiting_for_review: {
    label: t('applied_job.card.status.waiting_for_review'),
    color: 'text-amber-700',
    bgColor: 'bg-amber-100',
  },
  review_rejected: {
    label: t('applied_job.card.status.review_rejected'),
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  coordinator_interview_schedule: {
    label: t('applied_job.card.status.coordinator_interview_schedule'),
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  coordinator_interview_scheduled: {
    label: t('applied_job.card.status.coordinator_interview_scheduled'),
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  coordinator_interview_result: {
    label: t('applied_job.card.status.coordinator_interview_result'),
    color: 'text-purple-700',
    bgColor: 'bg-purple-100',
  },
  coordinator_interview_rejected: {
    label: t('applied_job.card.status.coordinator_interview_rejected'),
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  company_interview: {
    label: t('applied_job.card.status.company_interview'),
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-100',
  },
  company_interview_scheduled: {
    label: t('applied_job.card.status.company_interview_scheduled'),
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-100',
  },
  company_interview_rejected: {
    label: t('applied_job.card.status.company_interview_rejected'),
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  offer_price: {
    label: t('applied_job.card.status.offer_price'),
    color: 'text-teal-700',
    bgColor: 'bg-teal-100',
  },
  upload_document: {
    label: t('applied_job.card.status.upload_document'),
    color: 'text-orange-700',
    bgColor: 'bg-orange-100',
  },
  document_review: {
    label: t('applied_job.card.status.document_review'),
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-100',
  },
  document_rejected: {
    label: t('applied_job.card.status.document_rejected'),
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  goto_japan: {
    label: t('applied_job.card.status.goto_japan'),
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
}));

const getStatusConfig = (status: JobApplicationStatus) => {
  return statusConfig.value[status] || { label: status, color: 'text-gray-700', bgColor: 'bg-gray-100' };
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString(locale.value, { year: 'numeric', month: 'short', day: 'numeric' });
};

const shareJob = () => {
  if (navigator.share) {
    navigator.share({
      title: props.job.title,
      text: t('applied_job.card.share_text', { title: props.job.title, company: props.job.company }),
      url: `${window.location.origin}/job/${props.job.id}`,
    });
  } else {
    navigator.clipboard.writeText(`${window.location.origin}/job/${props.job.id}`);
  }
};
</script>

<template>
  <NuxtLink
    :to="`/job/${job.id}/apply-job`"
    class="flex flex-col gap-4 rounded-lg border border-gray-300 bg-white p-4 transition-all duration-200 hover:scale-[1.01] hover:shadow-lg md:flex-row md:gap-6 md:p-6"
  >
    <!-- Job Image -->
    <div class="h-48 w-full flex-shrink-0 overflow-hidden rounded-lg md:h-40 md:w-48">
      <img :src="job.image" :alt="job.company" class="h-full w-full object-contain" />
    </div>

    <!-- Job Content -->
    <div class="flex flex-1 flex-col justify-between">
      <div>
        <!-- Company Name -->
        <NuxtLink
          v-if="job.companyId"
          :to="`/company/${job.companyId}`"
          class="text-primary-500 hover:text-primary-600 mb-2 inline-block text-base font-semibold hover:underline md:text-lg"
          @click.stop
        >
          {{ job.company }}
        </NuxtLink>
        <h3 v-else class="text-primary-500 mb-2 text-base font-semibold md:text-lg">
          {{ job.company }}
        </h3>

        <!-- Job Title -->
        <h4 class="mb-3 text-xl font-bold text-neutral-800 md:text-2xl">
          {{ job.title }}
        </h4>

        <!-- Description -->
        <p class="mb-4 line-clamp-2 text-sm text-neutral-600 md:text-base">
          {{ job.description }}
        </p>

        <!-- Details -->
        <div class="flex flex-col justify-between md:flex-row md:border-t md:border-gray-200 md:pt-4">
          <div class="mb-4 flex flex-wrap gap-4 md:gap-6">
            <div>
              <p class="text-primary-500 mb-1 text-xs md:text-[16px]">{{ t('applied_job.card.salary') }}</p>
              <p class="text-sm font-bold text-black md:text-base">{{ job.salary }}</p>
            </div>
            <div>
              <p class="text-primary-500 mb-1 text-xs md:text-[16px]">{{ t('applied_job.card.location') }}</p>
              <p class="text-sm font-bold text-black md:text-base">{{ job.location }}</p>
            </div>
          </div>

          <div class="flex items-center justify-start gap-4 md:justify-end">
            <!-- Status Badge (replacing Apply Now button) -->
            <div class="flex flex-col items-start gap-1 md:items-end">
              <span
                class="rounded-lg px-4 py-2 text-sm font-semibold"
                :class="[getStatusConfig(job.status).color, getStatusConfig(job.status).bgColor]"
              >
                {{ getStatusConfig(job.status).label }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </NuxtLink>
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
