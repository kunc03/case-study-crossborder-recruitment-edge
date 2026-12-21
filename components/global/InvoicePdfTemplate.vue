<script setup lang="ts">
import type { InvoiceDetailResponse } from '~/services/payment';
import { format } from 'date-fns';

const props = defineProps<{
  invoice: InvoiceDetailResponse | null;
  statusLabel: string;
  isPaid: boolean;
}>();

const { t } = useI18n();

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
</script>

<template>
  <div v-if="invoice" id="invoice-pdf-content" class="invoice-pdf-container">
    <!-- Header -->
    <table class="mb-8 w-full">
      <tr>
        <td class="v-top">
          <img src="/images/kb-logo.svg" class="logo-img" />
          <div class="invoice-title">{{ t('payment_history.invoice.title') }}</div>
          <div class="invoice-id">#{{ invoice.external_id }}</div>
        </td>
        <td class="v-top text-right">
          <div :class="['status-badge', isPaid ? 'status--paid' : 'status--pending']">
            <span style="display: table-cell; vertical-align: middle; height: 7mm">{{ statusLabel }}</span>
          </div>
        </td>
      </tr>
    </table>

    <!-- Info Card -->
    <div class="details-card">
      <div class="section-mb">
        <div class="label-small">{{ t('payment_history.invoice.billed_to') }}</div>
        <div class="value-large">{{ invoice.metadata?.customer_name || 'User' }}</div>
        <div class="value-sub">{{ invoice.metadata?.payer_email || '-' }}</div>
      </div>

      <div class="divider"></div>

      <table class="section-mb w-full">
        <tr>
          <td class="w-half v-top">
            <div class="label-small">{{ t('payment_history.invoice.invoice_date') }}</div>
            <div class="value-normal">{{ formatDate(invoice.created_at) }}</div>
          </td>
          <td class="w-half v-top">
            <div v-if="invoice.paid_at">
              <div class="label-small">{{ t('payment_history.invoice.paid_date') }}</div>
              <div class="value-normal">{{ formatDate(invoice.paid_at) }}</div>
            </div>
          </td>
        </tr>
      </table>

      <div class="divider"></div>

      <div>
        <div class="label-small">{{ t('payment_history.invoice.item') }}</div>
        <table class="w-full">
          <tr>
            <td class="value-normal description-cell text-bold">{{ invoice.description }}</td>
            <td class="value-normal price-cell text-right">{{ formatCurrency(invoice.amount) }}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Total -->
    <table class="total-section w-full">
      <tr>
        <td class="total-label">{{ t('payment_history.invoice.total') }}</td>
        <td class="total-value text-right">{{ formatCurrency(invoice.amount) }}</td>
      </tr>
    </table>

    <!-- Banner -->
    <div v-if="isPaid" class="success-banner">&#10003; {{ t('payment_history.invoice.payment_received') }}</div>

    <!-- Footer -->
    <div class="footer-note">
      {{ t('payment_history.invoice.footer_note') }}
    </div>
  </div>
</template>

<style scoped>
.invoice-pdf-container {
  width: 148mm;
  padding: 10mm;
  background: #ffffff;
  font-family: 'Inter', 'Segoe UI', Roboto, sans-serif;
  color: #1f2937;
  line-height: 1.4;
  box-sizing: border-box;
}

.w-full {
  width: 100%;
  border-collapse: collapse;
}
.w-half {
  width: 50%;
}
.v-top {
  vertical-align: top;
}
.text-right {
  text-align: right;
}
.mb-8 {
  margin-bottom: 6mm;
}
.section-mb {
  margin-bottom: 4mm;
}
.text-bold {
  font-weight: 700;
}

.logo-img {
  height: 12mm;
  width: auto;
  margin-bottom: 4mm;
  display: block;
}
.invoice-title {
  font-size: 18pt;
  font-weight: 800;
  color: #111827;
}
.invoice-id {
  font-size: 9pt;
  color: #9ca3af;
  font-family: monospace;
}

.status-badge {
  display: inline-table;
  height: 8mm;
  padding: 0;
  font-size: 13pt;
  font-weight: 900;
  text-transform: uppercase;
  text-align: right;
  vertical-align: middle;
}
.status--paid {
  color: #10b981;
}
.status--pending {
  color: #f59e0b;
}

.details-card {
  background: #f9fafb;
  border-radius: 4mm;
  padding: 6mm;
  border: 0.3mm solid #f3f4f6;
  margin-bottom: 6mm;
}
.label-small {
  font-size: 7.5pt;
  font-weight: 800;
  text-transform: uppercase;
  color: #9ca3af;
  margin-bottom: 1.5mm;
}
.value-large {
  font-size: 14pt;
  font-weight: 700;
  color: #111827;
}
.value-normal {
  font-size: 11pt;
  font-weight: 600;
  color: #374151;
}
.value-sub {
  font-size: 10pt;
  color: #6b7280;
}
.divider {
  height: 0.2mm;
  background: #eceef1;
  margin: 4mm 0;
}
.description-cell {
  padding-right: 5mm;
}
.price-cell {
  color: #0d6e6e;
  font-weight: 700;
}

.total-section {
  margin-bottom: 8mm;
}
.total-label {
  font-size: 14pt;
  font-weight: 700;
  color: #4b5563;
}
.total-value {
  font-size: 24pt;
  font-weight: 900;
  color: #0d6e6e;
}

.success-banner {
  display: table;
  width: 100%;
  height: 10mm;
  text-align: center;
  background: #d1fae5;
  color: #065f46;
  font-size: 11pt;
  font-weight: 700;
  border-radius: 3mm;
  border: 0.3mm solid #10b981;
  box-sizing: border-box;
}
.footer-note {
  text-align: center;
  font-size: 9pt;
  color: #9ca3af;
  font-style: italic;
  margin-top: 10mm;
}
</style>
