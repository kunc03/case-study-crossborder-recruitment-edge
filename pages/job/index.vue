<script setup lang="ts">
import { onMounted } from 'vue';
import { useJobStore } from '@/stores/job';

const jobStore = useJobStore();
const { locale } = useI18n();

const fetchJobs = (lang?: string) => {
  jobStore.fetchRecommendedJobs(lang);
  jobStore.fetchRecentJobs(lang);
  jobStore.fetchJobBanner();
};

watch(locale, (newLang) => {
  fetchJobs(newLang);
});

onMounted(() => {
  fetchJobs(locale.value);
});
</script>

<template>
  <div class="job-portal-page bg-neutral-50">
    <div class="container mx-auto max-w-[1241px] px-4 pt-8">
      <GlobalBreadcrumbs class="mb-6" />
      <PagesJobPortalJobCarousel class="mb-12" />
    </div>

    <div class="container mx-auto max-w-[1241px] px-4 pb-16">
      <div class="flex flex-col gap-7 lg:flex-row">
        <div class="flex-1 lg:basis-[74%]">
          <PagesJobPortalJobList />
        </div>
        <div class="lg:basis-[26%]">
          <PagesJobPortalSidebar />
        </div>
      </div>
    </div>

    <div class="bg-white">
      <div class="container mx-auto max-w-[1241px] px-4 py-14">
        <PagesJobPortalNews />
      </div>
    </div>

    <div class="bg-white">
      <div class="container mx-auto max-w-[1241px] px-4 py-14">
        <PagesJobPortalFAQ />
      </div>
    </div>
  </div>
</template>
