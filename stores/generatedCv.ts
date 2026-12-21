import { GeneratedCvService } from '~/services/generatedCv';
import type { GeneratedCv } from '~/types/generatedCv';
import type { ErrorResponse } from '~/types/response';

const service = new GeneratedCvService();

export const useGeneratedCvStore = defineStore('generatedCv', () => {
  const loading = reactive({
    save: false,
    fetch: false,
  });

  const showModal = ref(false);

  const createOrUpdateGeneratedCv = async (body: GeneratedCv) => {
    loading.save = true;
    try {
      const res = await service.saveGeneratedCv(body);
      return res;
    } catch (err: unknown) {
      console.error(err);
      throw err;
    } finally {
      loading.save = false;
    }
  };

  const getLatestGeneratedCv = async (profileId: string) => {
    loading.fetch = true;
    try {
      const res = await service.getLatestGeneratedCv(profileId);
      return res;
    } catch (err: unknown) {
      console.error(err);
      return null;
    } finally {
      loading.fetch = false;
    }
  };

  return {
    loading,
    showModal,
    createOrUpdateGeneratedCv,
    getLatestGeneratedCv,
  };
});
