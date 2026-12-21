<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '~/stores/auth';
import { ViolationService } from '~/services/violation';
import type { CompanyViolation } from '~/types/violation';
import { getImageUrl } from '~/composables/useSupabase';
import IconWarning from '~/components/icon/Warning.vue';
import { format } from 'date-fns';

const { t } = useI18n();
const authStore = useAuthStore();
const violationService = new ViolationService();

definePageMeta({
  breadcrumbs: [
    { label: 'header.home', link: '/' },
    { label: 'violations.hero_title', link: '/violations' },
  ],
});

const violations = ref<CompanyViolation[]>([]);
const loading = ref(true);
const selectedViolation = ref<CompanyViolation | null>(null);
const isDetailModalVisible = ref(false);

const fetchViolations = async () => {
  if (!authStore.user?.id) return;

  loading.value = true;
  try {
    violations.value = await violationService.getMyViolations(authStore.user.id);
  } catch (error) {
    console.error('Error fetching violations:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchViolations();
});

const formatDate = (dateString: string) => {
  return format(new Date(dateString), 'dd MMM yyyy, HH:mm');
};

const getLevelSeverity = (level: string) => {
  switch (level) {
    case 'red':
      return 'danger';
    case 'yellow':
      return 'warn';
    case 'green':
      return 'success';
    default:
      return 'info';
  }
};

const viewDetail = (violation: CompanyViolation) => {
  selectedViolation.value = violation;
  isDetailModalVisible.value = true;
};
</script>

<template>
  <div class="min-h-screen bg-neutral-50">
    <!-- Breadcrumbs -->
    <div class="relative z-20 container mx-auto max-w-[1241px] px-4 py-6">
      <GlobalBreadcrumbs class="mb-6" />
    </div>

    <!-- Banner Section -->
    <div class="relative z-10 w-full">
      <!-- Mobile Banner -->
      <div class="relative sm:hidden">
        <img
          src="/images/banner-company-detail-mobile.svg"
          :alt="t('violations.hero_title')"
          class="w-full object-cover"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-3xl font-bold text-white drop-shadow-lg">{{ t('violations.hero_title') }}</h1>
        </div>
      </div>
      <!-- Desktop Banner -->
      <div class="relative hidden sm:block">
        <img
          src="/images/banner-company-detail-pc.svg"
          :alt="t('violations.hero_title')"
          class="w-full"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-4xl font-bold text-white drop-shadow-lg lg:text-5xl">
            {{ t('violations.hero_title') }}
          </h1>
        </div>
      </div>
    </div>

    <!-- Content Section -->
    <div class="container mx-auto max-w-[1241px] px-4 py-8">
      <div class="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200/50">
        <div v-if="loading" class="flex flex-col items-center justify-center p-12">
          <PProgressSpinner class="!h-10 !w-10" />
        </div>

        <div
          v-else-if="violations.length === 0"
          class="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div class="bg-primary-50 text-primary-500 mb-4 flex h-16 w-16 items-center justify-center rounded-full">
            <IconWarning class="h-8 w-8 text-neutral-400" />
          </div>
          <h3 class="mb-2 text-lg font-bold text-neutral-900">{{ t('violations.empty.title') }}</h3>
          <p class="max-w-sm text-neutral-500">{{ t('violations.empty.description') }}</p>
        </div>

        <div v-else class="w-full overflow-x-auto">
          <PDataTable :value="violations" class="w-full" :pt="{ root: { class: 'min-w-[800px]' } }">
            <PColumn :header="t('violations.table.date')" style="min-width: 160px">
              <template #body="{ data }">
                <span class="text-sm text-neutral-700">{{ formatDate(data.created_at) }}</span>
              </template>
            </PColumn>
            <PColumn field="title" :header="t('violations.table.title')" style="min-width: 200px">
              <template #body="{ data }">
                <span class="text-sm font-semibold text-neutral-900">{{ data.title }}</span>
              </template>
            </PColumn>
            <PColumn :header="t('violations.table.level')" style="min-width: 120px">
              <template #body="{ data }">
                <PTag
                  :value="t(`violations.level.${data.violation_level}`)"
                  :severity="getLevelSeverity(data.violation_level)"
                />
              </template>
            </PColumn>
            <PColumn :header="t('violations.table.action')" style="min-width: 120px">
              <template #body="{ data }">
                <PButton
                  :label="t('violations.table.detail')"
                  outlined
                  size="small"
                  class="font-semibold"
                  @click="viewDetail(data)"
                />
              </template>
            </PColumn>
          </PDataTable>
        </div>
      </div>
    </div>

    <!-- Detail Modal -->
    <PDialog
      v-model:visible="isDetailModalVisible"
      modal
      :header="t('violations.detail.title')"
      class="w-full max-w-[520px]"
    >
      <div v-if="selectedViolation" class="space-y-5">
        <div class="flex items-center gap-3 rounded-xl bg-neutral-50 p-4">
          <div class="min-w-0">
            <h4 class="truncate text-base font-bold text-neutral-800">{{ selectedViolation.title }}</h4>
            <p class="mt-1 text-sm text-neutral-500">{{ formatDate(selectedViolation.created_at) }}</p>
          </div>
          <div class="ml-auto">
            <PTag
              :value="t(`violations.level.${selectedViolation.violation_level}`)"
              :severity="getLevelSeverity(selectedViolation.violation_level)"
            />
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex flex-col gap-1">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{ t('violations.detail.reason') }}</span>
            <p class="text-sm whitespace-pre-wrap text-neutral-700">{{ selectedViolation.reason }}</p>
          </div>

          <div class="my-2 h-px bg-neutral-100"></div>

          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('violations.detail.created_by')
            }}</span>
            <span class="text-sm font-medium text-neutral-700">{{
              selectedViolation.creator?.full_name || 'Admin'
            }}</span>
          </div>

          <div class="mt-4 flex flex-col gap-2">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('violations.detail.attachment')
            }}</span>
            <div v-if="selectedViolation.attachment_url" class="mt-1">
              <a
                :href="getImageUrl(selectedViolation.attachment_url)"
                target="_blank"
                class="hover:text-primary-600 inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
              >
                <i class="pi pi-file text-lg"></i>
                <span>{{ t('violations.detail.attachment') }}</span>
                <i class="pi pi-external-link ml-1 text-xs"></i>
              </a>
            </div>
            <p v-else class="text-sm text-neutral-500 italic">{{ t('violations.detail.no_attachment') }}</p>
          </div>
        </div>
      </div>
    </PDialog>
  </div>
</template>

<style scoped>
:deep(.p-datatable-thead > tr > th) {
  background-color: var(--color-neutral-50);
  color: var(--color-neutral-600);
  font-weight: 700;
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.05em;
  padding-top: 1rem;
  padding-bottom: 1rem;
}

:deep(.p-datatable-tbody > tr) {
  border-bottom: 1px solid var(--color-neutral-100);
}

:deep(.p-datatable-tbody > tr:last-child) {
  border-bottom: 0;
}

:deep(.p-dialog-header) {
  padding-bottom: 0.5rem;
}

:deep(.p-dialog-content) {
  padding: 1rem 1.5rem 1.5rem;
}
</style>
