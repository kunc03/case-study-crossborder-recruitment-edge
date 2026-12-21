import { CompanyLogoService } from '~/services/companyLogo';
import type { CompanyLogo } from '~/types/companyLogo';
import type { SuccessResponseRest } from '~/types/response';

const companyLogoService = new CompanyLogoService();

export const usecompanyLogoStore = defineStore('companyLogo', () => {
  const companyLogos = ref<CompanyLogo[]>([]);

  const loading = reactive({
    companyLogo: false,
  });

  const getCompanyLogo = async (params: { type?: string } = {}) => {
    loading.companyLogo = true;
    try {
      const res = (await companyLogoService.getCompanyLogo(params)) as SuccessResponseRest<CompanyLogo[]>;

      if (res?.status === 200) {
        companyLogos.value = res.data;
      }

      loading.companyLogo = false;
    } catch (error) {
      loading.companyLogo = false;
    }
  };

  return { companyLogos, loading, getCompanyLogo };
});
