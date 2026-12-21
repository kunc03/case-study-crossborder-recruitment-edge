<script setup lang="ts">
import { computed } from 'vue';
import IconMarker from '@/components/icon/Marker.vue';
import IconDollarCircle from '@/components/icon/DollarCircle.vue';
import IconLanguageCircle from '@/components/icon/LanguageCircle.vue';
import IconBuildings from '@/components/icon/Buildings.vue';
import IconDocumentText from '@/components/icon/DocumentText.vue';
import IconCard from '@/components/icon/Card.vue';

interface Job {
  id?: string | string[] | number;
  title: string;
  company: string;
  location: string;
  salary: string;
  type: string;
  postedDate: string;
  image: string;
  salaryRange?: { range: string };
  japaneseLevelMin?: string;
  japaneseLevelMax?: string;
  placeOfWork?: string;
  visaType?: string;
  contract?: string;
}

const props = defineProps<{
  job: Job;
}>();

const { t } = useI18n();

const jobOverviewItems = computed(() => {
  const overview = [
    {
      label: t('job_portal.detail.overview_fields.salary'),
      value: props.job.salaryRange?.range ?? props.job.salary,
      icon: IconDollarCircle,
    },
    {
      label: t('job_portal.detail.overview_fields.location'),
      value: props.job.location,
      icon: IconMarker,
    },
    {
      label: t('job_portal.detail.overview_fields.japanese_level'),
      value:
        props.job.japaneseLevelMin === props.job.japaneseLevelMax
          ? props.job.japaneseLevelMin
          : `${props.job.japaneseLevelMin} - ${props.job.japaneseLevelMax}`,
      icon: IconLanguageCircle,
    },
    {
      label: t('job_portal.detail.overview_fields.place_of_work'),
      value: props.job.placeOfWork,
      icon: IconBuildings,
    },
    {
      label: t('job_portal.detail.overview_fields.visa_type'),
      value: props.job.visaType,
      icon: IconCard,
    },
    {
      label: t('job_portal.detail.overview_fields.contract'),
      value: props.job.contract,
      icon: IconDocumentText,
    },
  ];

  return overview.filter((item) => !!item.value);
});

onMounted(() => {
  // For debugging: log the computed overview items
  console.log('Job Overview Items:', props.job);
});
</script>

<template>
  <div v-if="jobOverviewItems.length" id="job-overview" class="pt-4">
    <h2 class="text-primary-500 text-2xl font-semibold">{{ $t('job_portal.detail.sections.overview') }}</h2>
    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <div v-for="item in jobOverviewItems" :key="item.label" class="flex items-center gap-3 px-3 py-2">
        <div class="text-primary-500 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DFF4F0]">
          <component :is="item.icon" class="h-5 w-5" />
        </div>
        <div class="flex flex-col">
          <span class="text-sm font-semibold text-gray-900">{{ item.label }}</span>
          <span class="text-sm text-gray-600 capitalize">{{ item.value }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
