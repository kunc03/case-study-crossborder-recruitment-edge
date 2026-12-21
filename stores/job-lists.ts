import { defineStore } from 'pinia';
import { ref } from 'vue';
import { JobListService } from '@/services/job-lists';
import type { CompanyJob, JobListQuery } from '~/types/job-lists';

// Public "Job Lists" page state (ported from kb-employer store/job-lists.ts).
// Jobs are split into two buckets: "Recommended" (slider) and "Other jobs"
// (filterable, paginated list), both from the `company_jobs` table.
export const useJobListStore = defineStore('jobList', () => {
  const service = new JobListService();

  const recommendedJobs = ref<CompanyJob[]>([]);
  const otherJobs = ref<CompanyJob[]>([]);
  const recommendedTotal = ref(0);
  const otherTotal = ref(0);

  const industries = ref<string[]>([]);
  const jobTitles = ref<string[]>([]);
  const prefectureOptions = ref<string[]>([]);

  // Default `true` so the first render (incl. SSR) shows skeletons instead of
  // briefly flashing an empty state before the initial fetch starts.
  const loadingRecommended = ref(true);
  const loadingOther = ref(true);
  const error = ref<string | null>(null);

  const toMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

  async function fetchIndustries() {
    try {
      industries.value = await service.getDistinctIndustries();
    } catch (err) {
      console.error('[jobListStore.fetchIndustries] Error:', err);
    }
    return industries.value;
  }

  async function fetchJobTitles() {
    try {
      jobTitles.value = await service.getDistinctJobTitles();
    } catch (err) {
      console.error('[jobListStore.fetchJobTitles] Error:', err);
    }
    return jobTitles.value;
  }

  async function fetchPrefectures() {
    try {
      prefectureOptions.value = await service.getDistinctPrefectures();
    } catch (err) {
      console.error('[jobListStore.fetchPrefectures] Error:', err);
    }
    return prefectureOptions.value;
  }

  async function fetchRecommendedJobs(filters: JobListQuery = {}) {
    loadingRecommended.value = true;
    error.value = null;
    try {
      const result = await service.getAllJobs({ ...filters, recommended: true });
      recommendedJobs.value = result.data;
      recommendedTotal.value = result.total;
      return result;
    } catch (err) {
      console.error('[jobListStore.fetchRecommendedJobs] Error:', err);
      error.value = toMessage(err);
      return null;
    } finally {
      loadingRecommended.value = false;
    }
  }

  async function fetchOtherJobs(filters: JobListQuery = {}) {
    loadingOther.value = true;
    error.value = null;
    try {
      const result = await service.getAllJobs({ ...filters, recommended: false });
      otherJobs.value = result.data;
      otherTotal.value = result.total;
      return result;
    } catch (err) {
      console.error('[jobListStore.fetchOtherJobs] Error:', err);
      error.value = toMessage(err);
      return null;
    } finally {
      loadingOther.value = false;
    }
  }

  function reset() {
    recommendedJobs.value = [];
    otherJobs.value = [];
    recommendedTotal.value = 0;
    otherTotal.value = 0;
    error.value = null;
  }

  return {
    recommendedJobs,
    otherJobs,
    recommendedTotal,
    otherTotal,
    industries,
    jobTitles,
    prefectureOptions,
    loadingRecommended,
    loadingOther,
    error,
    fetchIndustries,
    fetchJobTitles,
    fetchPrefectures,
    fetchRecommendedJobs,
    fetchOtherJobs,
    reset,
  };
});
