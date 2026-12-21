import { defineStore } from 'pinia';
import { JobService } from '@/services/job';
import type { Job, JobBanner } from '~/types/job';

const jobService = new JobService();

export const useJobStore = defineStore('job', {
  state: () => ({
    recommendedJobs: [] as Job[],
    recentJobs: [] as Job[],
    jobBanner: [] as JobBanner[],
    jobDetail: null as Job | null,
    archivedJobIds: [] as string[],
    archivedJobs: [] as Job[],
    loading: false,
    _loadingCount: 0,
    archiveLoading: false,
    error: null as string | null,
  }),

  getters: {
    isJobArchived: (state) => (jobId: string) => {
      return state.archivedJobIds.includes(jobId);
    },
  },

  actions: {
    _startLoading() {
      // If we're on the client and starting a load, but the count is somehow stuck
      // from SSR hydration, reset it.
      if (import.meta.client && this.loading && this._loadingCount === 0) {
        this._loadingCount = 0;
      }

      this._loadingCount++;
      this.loading = true;
    },
    _stopLoading() {
      this._loadingCount = Math.max(0, this._loadingCount - 1);
      if (this._loadingCount === 0) {
        this.loading = false;
      }
    },

    async fetchRecommendedJobs(lang: string = 'en') {
      this._startLoading();
      this.error = null;
      try {
        const data = await jobService.getRecommendedJobs(lang);
        this.recommendedJobs = (data as Job[]) || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[jobStore.fetchRecommendedJobs] Error:', err);
      } finally {
        this._stopLoading();
      }
    },

    async fetchRecentJobs(lang: string = 'en') {
      this._startLoading();
      this.error = null;
      try {
        const data = await jobService.getRecentJobs(lang);
        this.recentJobs = (data as Job[]) || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[jobStore.fetchRecentJobs] Error:', err);
      } finally {
        this._stopLoading();
      }
    },

    async fetchJobBanner() {
      this._startLoading();
      this.error = null;
      try {
        const data = await jobService.getJobBanner();
        this.jobBanner = data || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this._stopLoading();
      }
    },

    async fetchJobDetail(jobId: string, lang: string = 'en') {
      this._startLoading();
      this.error = null;
      try {
        const data = await jobService.getJobDetail(jobId, lang);
        this.jobDetail = data as Job;
        return data;
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[jobStore.fetchJobDetail] Error:', err);
        throw err;
      } finally {
        this._stopLoading();
      }
    },

    async fetchArchivedJobs(userId: string) {
      try {
        const data = await jobService.getArchivedJobIds(userId);
        this.archivedJobIds = data || [];
      } catch (err) {
        console.error('[jobStore.fetchArchivedJobs] Error:', err);
      }
    },

    async fetchArchivedJobsWithDetails(userId: string, lang: string = 'en') {
      this._startLoading();
      this.error = null;
      try {
        const [jobIds, jobs] = await Promise.all([
          jobService.getArchivedJobIds(userId),
          jobService.getArchivedJobs(userId, lang),
        ]);
        this.archivedJobIds = jobIds || [];
        this.archivedJobs = (jobs as Job[]) || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[jobStore.fetchArchivedJobsWithDetails] Error:', err);
      } finally {
        this._stopLoading();
      }
    },

    async toggleArchiveJob(jobId: string, userId: string) {
      this.archiveLoading = true;
      try {
        const isArchived = this.archivedJobIds.includes(jobId);
        if (isArchived) {
          await jobService.unarchiveJob(jobId, userId);
          this.archivedJobIds = this.archivedJobIds.filter((id) => id !== jobId);
        } else {
          await jobService.archiveJob(jobId, userId);
          this.archivedJobIds.push(jobId);
        }
      } catch (err) {
        console.error('[jobStore.toggleArchiveJob] Error:', err);
        throw err;
      } finally {
        this.archiveLoading = false;
      }
    },

    clearLoading() {
      this._loadingCount = 0;
      this.loading = false;
    },

    clearArchivedJobs() {
      this.archivedJobIds = [];
      this.archivedJobs = [];
    },
  },
});
