<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useAuthStore } from '~/stores/auth';
import { PaymentService, type PaymentInvoiceWithJob } from '~/services/payment';
import { format } from 'date-fns';
import IconDollarCircle from '~/components/icon/DollarCircle.vue';

const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

const { t } = useI18n();

definePageMeta({
  breadcrumbs: [
    { label: 'header.home', link: '/' },
    { label: 'header.payment_history', link: '/payment-history' },
  ],
});

const loading = ref(true);
const invoices = ref<PaymentInvoiceWithJob[]>([]);

const paymentService = new PaymentService();

// Search & Filters
const searchQuery = ref('');
const selectedStatus = ref<string | null>(null);

const statusOptions = computed(() => [
  { label: t('payment_history.filter.all_status'), value: null },
  { label: t('payment_history.status.pending'), value: 'pending' },
  { label: t('payment_history.status.paid'), value: 'paid' },
  { label: t('payment_history.status.settled'), value: 'settled' },
  { label: t('payment_history.status.expired'), value: 'expired' },
  { label: t('payment_history.status.failed'), value: 'failed' },
]);

// Currency formatter
const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) return null;
  return currencyFormatter.format(value);
};

const formatDate = (dateString: string) => {
  if (!dateString) return '-';
  return format(new Date(dateString), 'dd MMM yyyy, HH:mm');
};

const fetchInvoices = async () => {
  if (!user.value?.id) return;

  loading.value = true;
  try {
    invoices.value = await paymentService.getUserInvoicesWithJobDetails(user.value.id as string);
  } catch (error) {
    console.error('Error fetching payment invoices:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  await fetchInvoices();
});

// Helpers
const getJobTitle = (invoice: PaymentInvoiceWithJob) => {
  return invoice.job_applications?.job_postings?.job_title || '-';
};

const getCompanyName = (invoice: PaymentInvoiceWithJob) => {
  return invoice.job_applications?.job_postings?.companies?.company_name || '-';
};

const getCompanyLogo = (invoice: PaymentInvoiceWithJob) => {
  return invoice.job_applications?.job_postings?.companies?.company_logo || null;
};

const getPlanName = (invoice: PaymentInvoiceWithJob) => {
  return invoice.job_applications?.payment_plans?.name || invoice.description || '-';
};

const isPayable = (status: string) => {
  const s = status.toLowerCase();
  return s === 'pending' || s === 'unpaid' || s === 'failed';
};

const isPaid = (status: string) => {
  const s = status.toLowerCase();
  return s === 'paid' || s === 'settled';
};

const getStatusSeverity = (status: string) => {
  const s = status.toLowerCase();
  if (s === 'paid' || s === 'settled') return 'success';
  if (s === 'pending') return 'warn';
  if (s === 'expired' || s === 'failed') return 'danger';
  return 'info';
};

// Grouped data by job
const groupedInvoices = computed(() => {
  const filtered = filteredInvoices.value;
  const grouped: Record<
    string,
    {
      jobTitle: string;
      companyName: string;
      companyLogo: string | null;
      invoices: PaymentInvoiceWithJob[];
    }
  > = {};

  for (const inv of filtered) {
    const jobId = inv.job_applications?.job_postings?.id || 'no-job';
    if (!grouped[jobId]) {
      grouped[jobId] = {
        jobTitle: getJobTitle(inv),
        companyName: getCompanyName(inv),
        companyLogo: getCompanyLogo(inv),
        invoices: [],
      };
    }
    grouped[jobId].invoices.push(inv);
  }

  return grouped;
});

// Filtered invoices
const filteredInvoices = computed(() => {
  let result = invoices.value;

  if (selectedStatus.value) {
    result = result.filter((inv) => inv.status.toLowerCase() === selectedStatus.value);
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim();
    result = result.filter((inv) => {
      const jobTitle = getJobTitle(inv).toLowerCase();
      const companyName = getCompanyName(inv).toLowerCase();
      const planName = getPlanName(inv).toLowerCase();
      const description = (inv.description || '').toLowerCase();
      const externalId = inv.external_id.toLowerCase();
      return (
        jobTitle.includes(q) ||
        companyName.includes(q) ||
        planName.includes(q) ||
        description.includes(q) ||
        externalId.includes(q)
      );
    });
  }

  return result;
});

// Detail modal
const selectedInvoice = ref<PaymentInvoiceWithJob | null>(null);
const isDetailModalVisible = ref(false);

const viewDetail = (invoice: PaymentInvoiceWithJob) => {
  selectedInvoice.value = invoice;
  isDetailModalVisible.value = true;
};

// Invoice modal (for PDF invoice)
const selectedApplicationId = ref<string | null>(null);
const isInvoiceModalVisible = ref(false);

const viewInvoice = (invoice: PaymentInvoiceWithJob) => {
  const applicationId = invoice.job_application_id || invoice.metadata?.application_id;

  if (!applicationId) return;

  selectedApplicationId.value = applicationId as string;
  isInvoiceModalVisible.value = true;
};

// Pay action
const payingInvoiceId = ref<string | null>(null);

const handlePay = (invoice: PaymentInvoiceWithJob) => {
  if (invoice.payment_url) {
    payingInvoiceId.value = invoice.id;
    window.open(invoice.payment_url, '_blank');
    setTimeout(() => {
      payingInvoiceId.value = null;
    }, 2000);
  }
};

// Reset filters
const resetFilters = () => {
  searchQuery.value = '';
  selectedStatus.value = null;
};

const hasActiveFilters = computed(() => {
  return searchQuery.value.trim() !== '' || selectedStatus.value !== null;
});
</script>

<template>
  <div class="min-h-screen bg-neutral-50 pb-20">
    <GlobalInvoiceModal v-model:visible="isInvoiceModalVisible" :application-id="selectedApplicationId" />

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
          :alt="t('payment_history.hero_title')"
          class="w-full object-cover"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-3xl font-bold text-white drop-shadow-lg">{{ t('payment_history.hero_title') }}</h1>
        </div>
      </div>
      <!-- Desktop Banner -->
      <div class="relative hidden sm:block">
        <img
          src="/images/banner-company-detail-pc.svg"
          :alt="t('payment_history.hero_title')"
          class="w-full"
          preload
        />
        <div class="absolute inset-0 flex items-center justify-center">
          <h1 class="text-4xl font-bold text-white drop-shadow-lg lg:text-5xl">
            {{ t('payment_history.hero_title') }}
          </h1>
        </div>
      </div>
    </div>

    <!-- Content Section -->
    <div class="container mx-auto max-w-[1241px] px-4 py-8">
      <!-- Loading State -->
      <div v-if="loading" class="flex justify-center py-16">
        <div class="border-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-transparent"></div>
      </div>

      <!-- Empty State (no data at all) -->
      <div
        v-else-if="invoices.length === 0"
        class="flex flex-col items-center justify-center rounded-2xl bg-white p-12 text-center shadow-sm"
      >
        <div class="mb-6 rounded-full bg-neutral-100 p-6">
          <IconDollarCircle class="h-16 w-16 text-neutral-400" />
        </div>
        <h2 class="mb-2 text-2xl font-bold text-neutral-800">{{ t('payment_history.empty.title') }}</h2>
        <p class="mb-8 text-neutral-500">{{ t('payment_history.empty.description') }}</p>
        <NuxtLink to="/job">
          <PButton :label="t('payment_history.empty.button')" />
        </NuxtLink>
      </div>

      <!-- Main content with data -->
      <div v-else class="space-y-6">
        <!-- Search & Filter Bar -->
        <div class="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div class="relative flex-1">
            <i class="pi pi-search absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"></i>
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="t('payment_history.search_placeholder')"
              class="focus:border-primary-400 w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pr-4 pl-10 text-sm text-neutral-700 transition-colors outline-none focus:bg-white"
            />
          </div>
          <PSelect
            v-model="selectedStatus"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            :placeholder="t('payment_history.filter.status')"
            class="w-full sm:w-48"
          />
          <PButton
            v-if="hasActiveFilters"
            :label="t('payment_history.filter.clear')"
            icon="pi pi-filter-slash"
            text
            size="small"
            severity="secondary"
            @click="resetFilters"
          />
        </div>

        <!-- No results after filter -->
        <div
          v-if="filteredInvoices.length === 0"
          class="flex flex-col items-center justify-center rounded-2xl bg-white p-12 text-center shadow-sm"
        >
          <i class="pi pi-search mb-4 text-4xl text-neutral-300"></i>
          <h3 class="mb-2 text-lg font-bold text-neutral-600">{{ t('payment_history.filter.no_results') }}</h3>
          <p class="mb-4 text-sm text-neutral-400">{{ t('payment_history.filter.no_results_desc') }}</p>
          <PButton :label="t('payment_history.filter.clear')" icon="pi pi-filter-slash" text @click="resetFilters" />
        </div>

        <!-- Grouped invoices by job -->
        <div
          v-for="(group, jobId) in groupedInvoices"
          :key="jobId"
          class="overflow-hidden rounded-2xl bg-white shadow-sm"
        >
          <!-- Group Header -->
          <div class="flex items-center gap-4 border-b border-neutral-100 bg-neutral-50/50 px-5 py-4">
            <div
              v-if="group.companyLogo"
              class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm"
            >
              <img :src="group.companyLogo" class="h-full w-full object-cover" />
            </div>
            <div
              v-else
              class="bg-primary-100 text-primary-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <i class="pi pi-briefcase text-lg"></i>
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="truncate text-sm font-bold text-neutral-800">{{ group.jobTitle }}</h3>
              <p class="text-xs text-neutral-500">{{ group.companyName }}</p>
            </div>
            <PTag
              :value="`${group.invoices.length} ${t('payment_history.transactions')}`"
              severity="secondary"
              class="shrink-0"
            />
          </div>

          <!-- Invoices Table in Group -->
          <PDataTable :value="group.invoices" responsive-layout="scroll" class="p-datatable-sm">
            <PColumn
              field="created_at"
              :header="t('payment_history.table.date')"
              class="!py-4"
              style="min-width: 160px"
            >
              <template #body="{ data }">
                <span class="text-sm text-neutral-600">{{ formatDate(data.created_at) }}</span>
              </template>
            </PColumn>
            <PColumn field="description" :header="t('payment_history.table.package')" style="min-width: 200px">
              <template #body="{ data }">
                <div>
                  <span class="text-sm font-medium text-neutral-800">{{ getPlanName(data) }}</span>
                  <p v-if="data.external_id" class="mt-0.5 font-mono text-xs text-neutral-400">
                    {{ data.external_id }}
                  </p>
                </div>
              </template>
            </PColumn>
            <PColumn field="amount" :header="t('payment_history.table.amount')" style="min-width: 140px">
              <template #body="{ data }">
                <span class="text-primary-600 text-sm font-bold">{{ formatCurrency(data.amount) }}</span>
              </template>
            </PColumn>
            <PColumn field="status" :header="t('payment_history.table.status')" style="min-width: 120px">
              <template #body="{ data }">
                <PTag
                  :value="t(`payment_history.status.${data.status.toLowerCase()}`)"
                  :severity="getStatusSeverity(data.status)"
                />
              </template>
            </PColumn>
            <PColumn field="expiry_date" :header="t('payment_history.table.deadline')" style="min-width: 160px">
              <template #body="{ data }">
                <span v-if="data.expiry_date" class="text-sm font-medium text-amber-600">
                  {{ formatDate(data.expiry_date) }}
                </span>
                <span v-else class="text-sm text-neutral-400">-</span>
              </template>
            </PColumn>
            <PColumn :header="t('payment_history.table.action')" style="min-width: 240px">
              <template #body="{ data }">
                <div class="flex items-center gap-2">
                  <!-- View Detail -->
                  <PButton
                    :label="t('payment_history.table.detail')"
                    outlined
                    size="small"
                    class="flex justify-center font-semibold"
                    @click="viewDetail(data)"
                  />
                  <!-- Pay Button (only when payable) -->
                  <PButton
                    v-if="isPayable(data.status) && data.payment_url"
                    :label="t('payment_history.table.pay')"
                    size="small"
                    severity="warn"
                    class="flex justify-center font-semibold"
                    :loading="payingInvoiceId === data.id"
                    @click="handlePay(data)"
                  />
                  <!-- Download Invoice (only when paid) -->
                  <PButton
                    v-if="isPaid(data.status) && (data.job_application_id || data.metadata?.application_id)"
                    :label="t('payment_history.table.download')"
                    size="small"
                    severity="success"
                    class="flex justify-center font-semibold"
                    @click="viewInvoice(data)"
                  />
                </div>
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
      :header="t('payment_history.detail.title')"
      class="w-full max-w-[520px]"
    >
      <div v-if="selectedInvoice" class="space-y-5">
        <!-- Job Info -->
        <div
          v-if="selectedInvoice.job_applications?.job_postings"
          class="flex items-center gap-3 rounded-xl bg-neutral-50 p-4"
        >
          <div
            v-if="getCompanyLogo(selectedInvoice)"
            class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm"
          >
            <img :src="getCompanyLogo(selectedInvoice)!" class="h-full w-full object-cover" />
          </div>
          <div
            v-else
            class="bg-primary-100 text-primary-600 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          >
            <i class="pi pi-briefcase text-xl"></i>
          </div>
          <div class="min-w-0">
            <h4 class="truncate text-sm font-bold text-neutral-800">{{ getJobTitle(selectedInvoice) }}</h4>
            <p class="text-xs text-neutral-500">{{ getCompanyName(selectedInvoice) }}</p>
          </div>
        </div>

        <!-- Invoice Info -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.detail.invoice_id')
            }}</span>
            <span class="font-mono text-sm text-neutral-700">{{ selectedInvoice.external_id }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.detail.package')
            }}</span>
            <span class="text-sm font-medium text-neutral-700">{{ getPlanName(selectedInvoice) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.table.amount')
            }}</span>
            <span class="text-primary-600 text-lg font-black">{{ formatCurrency(selectedInvoice.amount) }}</span>
          </div>
          <div class="h-px bg-neutral-100"></div>
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.table.status')
            }}</span>
            <PTag
              :value="t(`payment_history.status.${selectedInvoice.status.toLowerCase()}`)"
              :severity="getStatusSeverity(selectedInvoice.status)"
            />
          </div>
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{ t('payment_history.table.date') }}</span>
            <span class="text-sm text-neutral-700">{{ formatDate(selectedInvoice.created_at) }}</span>
          </div>
          <div v-if="selectedInvoice.paid_at" class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.invoice.paid_date')
            }}</span>
            <span class="text-sm text-neutral-700">{{ formatDate(selectedInvoice.paid_at) }}</span>
          </div>
          <div v-if="selectedInvoice.expiry_date" class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.detail.expiry')
            }}</span>
            <span class="text-sm text-neutral-700">{{ formatDate(selectedInvoice.expiry_date) }}</span>
          </div>
          <div v-if="selectedInvoice.description" class="flex items-start justify-between gap-4">
            <span class="shrink-0 text-xs font-semibold text-neutral-400 uppercase">{{
              t('payment_history.table.description')
            }}</span>
            <span class="text-right text-sm text-neutral-700">{{ selectedInvoice.description }}</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2 pt-2 sm:flex-row">
          <PButton
            v-if="isPayable(selectedInvoice.status) && selectedInvoice.payment_url"
            :label="t('payment_history.table.pay')"
            icon="pi pi-credit-card"
            class="flex-1"
            severity="warn"
            @click="handlePay(selectedInvoice)"
          />
          <PButton
            v-if="
              isPaid(selectedInvoice.status) &&
              (selectedInvoice.job_application_id || selectedInvoice.metadata?.application_id)
            "
            :label="t('payment_history.invoice.download')"
            icon="pi pi-download"
            class="flex-1"
            @click="
              viewInvoice(selectedInvoice);
              isDetailModalVisible = false;
            "
          />
          <PButton
            :label="t('auth.logout.cancel_button')"
            severity="secondary"
            outlined
            class="flex-1"
            @click="isDetailModalVisible = false"
          />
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
