<script setup lang="ts">
import { PaymentService, type PaymentInvoice, type InvoiceDetailResponse } from '~/services/payment';
import { format } from 'date-fns';
import InvoicePdfTemplate from './InvoicePdfTemplate.vue';

const props = defineProps<{
  visible: boolean;
  applicationId: string | null;
}>();

const emit = defineEmits(['update:visible']);

const { t } = useI18n();
const paymentService = new PaymentService();

const loading = ref(false);
const downloading = ref(false);
const invoice = ref<InvoiceDetailResponse | null>(null);

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) return 'Rp 0';
  return currencyFormatter.format(value);
};

const formatDate = (dateString: string | null) => {
  if (!dateString) return '-';
  return format(new Date(dateString), 'dd MMMM yyyy, HH:mm');
};

const fetchInvoiceDetail = async () => {
  if (!props.applicationId) return;
  loading.value = true;
  try {
    invoice.value = await paymentService.getInvoiceDetail(props.applicationId);
  } catch (error) {
    console.error('Error fetching invoice detail:', error);
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.visible,
  (newVal) => {
    if (newVal && props.applicationId) {
      fetchInvoiceDetail();
    } else {
      invoice.value = null;
    }
  },
);

const statusLabel = computed(() => {
  if (!invoice.value) return '';
  return t(`payment_history.status.${invoice.value.status.toLowerCase()}`);
});

const isPaid = computed(() => {
  if (!invoice.value) return false;
  const s = invoice.value.status.toLowerCase();
  return s === 'paid' || s === 'settled';
});

const downloadPdf = async () => {
  if (!invoice.value) return;
  downloading.value = true;
  try {
    const html2pdf = (await import('html2pdf.js')).default;
    const element = document.getElementById('invoice-pdf-content');
    if (!element) throw new Error('PDF content element not found');

    const fileName = `Invoice-${invoice.value.external_id}`;

    await html2pdf()
      .set({
        margin: 0,
        filename: `${fileName}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 3,
          useCORS: true,
          letterRendering: true,
          logging: false,
        },
        jsPDF: {
          unit: 'mm',
          format: 'a5',
          orientation: 'portrait',
        },
      })
      .from(element)
      .save();
  } catch (error) {
    console.error('Error generating PDF:', error);
  } finally {
    downloading.value = false;
  }
};
</script>

<template>
  <div>
    <!-- PDF Template HIDDEN but at (0,0) for stable capture -->
    <div style="position: fixed; top: 0; left: 0; z-index: -1; opacity: 0; pointer-events: none; overflow: hidden">
      <InvoicePdfTemplate :invoice="invoice" :status-label="statusLabel" :is-paid="isPaid" />
    </div>

    <PDialog
      :visible="visible"
      modal
      header=" "
      class="w-full max-w-[500px] border-none"
      @update:visible="emit('update:visible', $event)"
    >
      <div v-if="loading" class="flex flex-col items-center justify-center py-16">
        <div class="border-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-transparent"></div>
      </div>

      <div v-else-if="invoice" class="p-2 md:p-4">
        <!-- Header -->
        <div class="mb-6 flex items-center justify-between">
          <div>
            <img src="/images/kb-mark.svg" class="bg-primary-600 mb-2 h-10 w-auto rounded-lg p-2" />
            <h2 class="text-xl font-bold text-neutral-800">{{ t('payment_history.invoice.title') }}</h2>
            <p class="text-xs text-neutral-500">#{{ invoice.external_id }}</p>
          </div>
          <div class="text-right">
            <PTag :value="statusLabel" :severity="isPaid ? 'success' : 'warn'" />
          </div>
        </div>

        <!-- Details -->
        <div class="space-y-4 rounded-xl bg-neutral-50 p-6">
          <div>
            <span class="text-[10px] font-bold tracking-wider text-neutral-400 uppercase">{{
              t('payment_history.invoice.billed_to')
            }}</span>
            <p class="text-sm font-bold text-neutral-800">{{ invoice.metadata?.customer_name || 'User' }}</p>
            <p class="text-xs text-neutral-500">{{ invoice.metadata?.payer_email || '-' }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4 border-t border-neutral-200 pt-4">
            <div>
              <span class="text-[10px] font-bold tracking-wider text-neutral-400 uppercase">{{
                t('payment_history.invoice.invoice_date')
              }}</span>
              <p class="text-xs font-semibold text-neutral-800">{{ formatDate(invoice.created_at) }}</p>
            </div>
            <div v-if="invoice.paid_at">
              <span class="text-[10px] font-bold tracking-wider text-neutral-400 uppercase">{{
                t('payment_history.invoice.paid_date')
              }}</span>
              <p class="text-xs font-semibold text-neutral-800">{{ formatDate(invoice.paid_at) }}</p>
            </div>
          </div>
          <div class="border-t border-neutral-200 pt-4">
            <span class="text-[10px] font-bold tracking-wider text-neutral-400 uppercase">{{
              t('payment_history.invoice.item')
            }}</span>
            <div class="mt-1 flex items-center justify-between">
              <p class="text-sm font-bold text-neutral-800">{{ invoice.description }}</p>
              <p class="text-primary-600 text-sm font-bold">{{ formatCurrency(invoice.amount) }}</p>
            </div>
          </div>
        </div>

        <div class="mt-6 flex items-center justify-between px-2">
          <span class="text-sm font-bold text-neutral-600">{{ t('payment_history.invoice.total') }}</span>
          <span class="text-primary-600 text-2xl font-black">{{ formatCurrency(invoice.amount) }}</span>
        </div>

        <div class="mt-6 flex gap-3">
          <PButton
            :label="t('payment_history.invoice.download')"
            icon="pi pi-download"
            class="flex-1"
            :loading="downloading"
            @click="downloadPdf"
          />
          <PButton
            :label="$t('auth.logout.cancel_button')"
            severity="secondary"
            outlined
            class="flex-1"
            @click="emit('update:visible', false)"
          />
        </div>
        <p class="mt-4 text-center text-[10px] text-neutral-400 italic">
          {{ t('payment_history.invoice.footer_note') }}
        </p>
      </div>
      <div v-else class="flex flex-col items-center justify-center py-16">
        <p class="text-sm text-neutral-500">Could not load invoice data.</p>
      </div>
    </PDialog>
  </div>
</template>

<style scoped>
:deep(.p-dialog-header) {
  padding: 0;
  height: 0;
  border: none;
  background: white;
}
:deep(.p-dialog-content) {
  padding: 1rem;
  background: white;
  border-radius: 1.5rem;
}
</style>
