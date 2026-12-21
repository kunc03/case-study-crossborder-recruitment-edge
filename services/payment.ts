import { useSupabase } from '~/composables/useSupabase';

export interface InvoiceMetadata {
  customer_name?: string;
  payer_email?: string;
  application_id?: string;
  [key: string]: unknown;
}

export interface PaymentInvoice {
  id: string;
  user_id: string;
  external_id: string;
  amount: number;
  status: string;
  payment_url: string | null;
  xendit_invoice_id: string | null;
  description: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  metadata: InvoiceMetadata;
  job_application_id: string | null;
  expiry_date: string | null;
}

export interface PaymentInvoiceWithJob extends PaymentInvoice {
  job_applications: {
    id: string;
    job_id: string;
    status: string;
    job_postings: {
      id: string;
      job_title: string;
      companies: {
        id: string;
        company_name: string;
        company_logo: string | null;
      } | null;
    } | null;
    payment_plans: {
      id: string;
      name: string;
      description?: string;
      amount: number;
    } | null;
  } | null;
}

export interface InvoiceDetailResponse extends PaymentInvoice {
  xendit_data?: Record<string, unknown>;
}

export class PaymentService {
  private get supabase() {
    return useSupabase();
  }

  async getUserInvoices(userId: string): Promise<PaymentInvoice[]> {
    try {
      const { data, error } = await this.supabase
        .from('payment_invoices')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as PaymentInvoice[]) || [];
    } catch (error) {
      console.error('[PaymentService.getUserInvoices] Error:', error);
      throw error;
    }
  }

  async getUserInvoicesWithJobDetails(userId: string): Promise<PaymentInvoiceWithJob[]> {
    try {
      const { data, error } = await this.supabase
        .from('payment_invoices')
        .select(
          `
          *,
          job_applications (
            id,
            job_id,
            status,
            job_postings (
              id,
              job_title,
              companies (
                id,
                company_name,
                company_logo
              )
            ),
            payment_plans (
              id,
              name,
              description,
              amount
            )
          )
        `,
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as unknown as PaymentInvoiceWithJob[]) || [];
    } catch (error) {
      console.error('[PaymentService.getUserInvoicesWithJobDetails] Error:', error);
      throw error;
    }
  }

  async getInvoiceUrl(applicationId: string): Promise<string> {
    try {
      const { data, error } = await this.supabase.functions.invoke(
        `payment/get-invoice?application_id=${applicationId}`,
        {
          method: 'GET',
        },
      );

      if (error) throw error;

      // Type safety for internal function response
      const responseData = data as { data?: { payment_url?: string }; payment_url?: string };
      const url = responseData?.data?.payment_url || responseData?.payment_url;

      if (!url) {
        throw new Error('Invoice URL not found in response');
      }

      return url;
    } catch (error) {
      console.error('[PaymentService.getInvoiceUrl] Error:', error);
      throw error;
    }
  }

  async getInvoiceDetail(applicationId: string): Promise<InvoiceDetailResponse> {
    try {
      const { data, error } = await this.supabase.functions.invoke(
        `payment/get-invoice?application_id=${applicationId}`,
        {
          method: 'GET',
        },
      );

      if (error) throw error;

      const invoiceData = (data as { data?: InvoiceDetailResponse })?.data || (data as InvoiceDetailResponse);
      if (!invoiceData) {
        throw new Error('Invoice data not found in response');
      }

      return invoiceData;
    } catch (error) {
      console.error('[PaymentService.getInvoiceDetail] Error:', error);
      throw error;
    }
  }
}
