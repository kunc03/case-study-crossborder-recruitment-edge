import { ref } from 'vue';
import { JobListService } from '~/services/job-lists';
import type { CompanyJobDetail } from '~/types/job-lists';

// Ported from kb-employer composables/useCompanyJobDetail.ts (used by /job-lists/[id]).
export function useCompanyJobDetail() {
  const service = new JobListService();

  const data = ref<CompanyJobDetail | null>(null);
  const isLoading = ref<boolean>(false);
  const isNotFound = ref<boolean>(false);
  const isError = ref<boolean>(false);

  async function getJobDetail(id: string, isPreview: boolean = false) {
    isLoading.value = true;
    isNotFound.value = false;
    isError.value = false;
    data.value = null;

    try {
      const result = await service.getJobDetailById(id, isPreview);
      if (!result) {
        isNotFound.value = true;
      } else {
        data.value = result;
      }
    } catch (err) {
      console.error('Failed to fetch job detail:', err);
      isError.value = true;
      isNotFound.value = true;
    } finally {
      isLoading.value = false;
    }
  }

  return {
    data,
    isLoading,
    isNotFound,
    isError,
    getJobDetail,
  };
}
