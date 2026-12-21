<script setup lang="ts">
import { onMounted } from 'vue';
import { useCompanyStore } from '@/stores/company';
import { getImageUrl } from '~/composables/useSupabase';

const route = useRoute();
const companyStore = useCompanyStore();

const companyId = computed(() => route.params.id as string);
const { locale } = useI18n();

onMounted(() => {
  if (companyId.value) {
    companyStore.fetchCompanyById(companyId.value, locale.value);
  }
});

watch(locale, (newLang) => {
  if (companyId.value) {
    companyStore.fetchCompanyById(companyId.value, newLang);
  }
});

const company = computed(() => companyStore.company);
const loading = computed(() => companyStore.loading);

const companyLogo = computed(() => {
  if (company.value?.company_logo) {
    return getImageUrl(company.value.company_logo);
  }
  return '/images/no-data.svg';
});

const establishedYear = computed(() => {
  if (company.value?.established_year) {
    const date = new Date(company.value.established_year);
    return date.getFullYear();
  }
  return '-';
});
</script>

<template>
  <div :key="$route.fullPath" class="min-h-screen bg-neutral-50">
    <!-- Content -->
    <div class="relative z-20 container mx-auto max-w-[1241px] px-4 py-6">
      <!-- Company Header Card with Logo -->
      <GlobalBreadcrumbs class="mb-6" :custom-last-label="company?.company_name" />
      <div class="relative mt-16 rounded-2xl">
        <!-- Company Info Section -->
        <div class="flex flex-row gap-6">
          <!-- Logo -->
          <div
            class="company-logo flex h-36 w-36 flex-shrink-0 items-center justify-center overflow-hidden border border-gray-100 bg-white shadow-sm lg:h-64 lg:w-64"
          >
            <img
              v-if="!loading"
              :src="companyLogo"
              :alt="company?.company_name || $t('job_portal.detail.company.profile')"
              class="h-full w-full object-contain p-2"
            />
            <div v-else class="flex h-full w-full items-center justify-center">
              <div class="border-primary-500 h-8 w-8 animate-spin rounded-full border-4 border-t-transparent"></div>
            </div>
          </div>

          <!-- Company Details -->
          <div class="flex flex-col gap-2">
            <!-- Industry Sector Badge -->
            <div v-if="company?.industry_sector" class="flex">
              <span
                class="text-primary-700 inline-flex items-center rounded-full border border-gray-300 bg-neutral-50 px-3 py-1 text-[10px] font-medium"
              >
                {{ company.industry_sector }}
              </span>
            </div>

            <!-- Company Name -->
            <p class="text-[17px] font-bold text-gray-900 sm:text-3xl">
              <template v-if="loading">
                <div class="h-8 w-48 animate-pulse rounded bg-gray-200"></div>
              </template>
              <template v-else>
                {{ company?.company_name || 'Company Name' }}
              </template>
            </p>

            <!-- Established Year -->
            <div class="flex items-center gap-2 text-gray-600">
              <span class="text-sm sm:text-base">
                {{ $t('company_detail.established_year') }} <span class="ml-2">{{ establishedYear }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Full Width Banner - Positioned to overlap with company logo at its vertical center -->
    <div class="banner-section relative z-10 -mt-[72px] w-full lg:-mt-[160px]">
      <!-- Mobile Banner -->
      <img
        src="/images/banner-company-detail-mobile.svg"
        alt="Company Banner"
        class="w-full object-cover object-right sm:hidden"
        preload
      />
      <!-- Desktop Banner -->
      <img
        src="/images/banner-company-detail-pc.svg"
        alt="Company Banner"
        class="hidden w-full sm:block"
        preload
      />
    </div>

    <!-- Company Info Section -->
    <div class="container mx-auto max-w-[1241px] px-4 py-8">
      <div class="rounded-2xl bg-white p-6 shadow-sm">
        <PagesCompanyInfoSection :company="company" :loading="loading" />
      </div>
    </div>

    <!-- Company Facilities Section -->
    <div class="container mx-auto max-w-[1241px] px-4 pb-8">
      <div class="rounded-2xl bg-white p-6 shadow-sm">
        <PagesCompanyFacilitiesSection :company="company" :loading="loading" />
      </div>
    </div>

    <!-- Company Media Section -->
    <div class="container mx-auto max-w-[1241px] px-4 pb-8">
      <div class="rounded-2xl lg:bg-white lg:p-6">
        <PagesCompanyMediaSection :company="company" :loading="loading" />
      </div>
    </div>

    <!-- Company Jobs Section -->
    <div class="container mx-auto max-w-[1241px] px-4 pb-8">
      <div class="rounded-2xl bg-white p-6 shadow-sm">
        <PagesCompanyJobsSection :company-id="companyId" />
      </div>
    </div>
  </div>
</template>

<style scoped></style>
