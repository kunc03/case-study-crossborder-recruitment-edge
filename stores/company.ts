import { defineStore } from 'pinia';
import { CompanyService } from '@/services/company';
import type { Company, CompanyCard } from '~/types/company';

const companyService = new CompanyService();

export const useCompanyStore = defineStore('company', {
  state: () => ({
    company: null as Company | null,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async fetchCompanyById(id: string, lang: string = 'en') {
      this.loading = true;
      this.error = null;
      try {
        const data = await companyService.getCompanyById(id, lang);
        this.company = data;
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[companyStore.fetchCompanyById] Error:', err);
      } finally {
        this.loading = false;
      }
    },

    resetCompany() {
      this.company = null;
      this.error = null;
    },
  },
});

export const useAllCompanyStore = defineStore('allCompany', {
  state: () => ({
    companies: null as CompanyCard[] | null,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async fetchAllCompanies(lang: string = 'en') {
      this.loading = true;
      this.error = null;
      try {
        const data = await companyService.getAllCompanies(lang);
        this.companies = data;
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        console.error('[allCompanyStore.fetchAllCompanies] Error:', err);
      } finally {
        this.loading = false;
      }
    },

    resetCompany() {
      this.companies = null;
      this.error = null;
    },
  },
});
