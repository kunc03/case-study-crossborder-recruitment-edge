import type {
  JobApplication,
  CreateJobApplicationPayload,
  UpdateJobApplicationPayload,
  JobApplicationStatus,
  MasterBankAccount,
} from '~/types/jobApplication';
import type { Job } from '~/types/job';
import { format } from 'date-fns';

// Application files interface
export interface ApplicationFiles {
  id: string;
  application_id: string;
  cv: string | null;
  cv_generated: string | null;
  language_certificate: string | null;
  ssw_certificate: string | null;
  payment_upload: string | null;
  document_preparation: string | null;
  passport_document: string | null;
  passport_photo: string | null;
  highest_degree: string | null;
  transcript: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyInterviewReservation {
  id: string;
  job_application_id: string;
  start_time_japan: string;
  end_time_japan: string;
  start_time_indo: string;
  end_time_indo: string;
  date: string;
  room_name: string | null;
  reminder_sent: boolean;
  created_at: string;
  updated_at: string;
}

export type JobApplicationWithDetails = JobApplication & {
  job_postings: Job | null;
};

// Create application files payload
export interface CreateApplicationFilesPayload {
  application_id: string;
  cv?: string | null;
  cv_generated?: string | null;
  language_certificate?: string | null;
  ssw_certificate?: string | null;
  highest_degree?: string | null;
}

export class JobApplicationService {
  private get supabase() {
    return useSupabase();
  }

  /**
   * Get job application by job_id and user_id
   */
  async getApplication(jobId: string, userId: string): Promise<JobApplication | null> {
    try {
      const { data, error } = await this.supabase
        .from('job_applications')
        .select('*, payment_plans(*)')
        .eq('job_id', jobId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw new Error(error.message);
      }
      return data;
    } catch (err: unknown) {
      console.error('[JobApplicationService.getApplication] Error:', err);
      throw err instanceof Error ? err : new Error((err as { message?: string })?.message || String(err));
    }
  }

  /**
   * Get all applications for a user
   */
  async getUserApplications(userId: string): Promise<JobApplication[]> {
    try {
      const { data, error } = await this.supabase
        .from('job_applications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return data || [];
    } catch (error: unknown) {
      console.error('[JobApplicationService.getUserApplications] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Get all applications for a user with job and company details
   */
  async getUserApplicationsWithJobDetails(
    userId: string,
    requestedLang: string = 'en',
  ): Promise<JobApplicationWithDetails[]> {
    try {
      const { data, error } = await this.supabase
        .from('job_applications')
        .select(
          `
          *,
          job_postings (
            id,
            job_title,
            job_description,
            city,
            prefecture,
            salary_start,
            salary_end,
            job_photos (image),
            job_posting_translations (*),
            companies (
              id,
              company_name,
              company_logo
            )
          )
        `,
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      if (!data) return [];

      const applications = data as unknown as JobApplicationWithDetails[];

      // Flatten translations for each job posting
      const processedApplications = applications.map((app) => {
        if (app.job_postings) {
          app.job_postings = this.flattenJob(app.job_postings, requestedLang);
        }
        return app;
      });

      return processedApplications;
    } catch (error: unknown) {
      console.error('[JobApplicationService.getUserApplicationsWithJobDetails] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  private mapLang(lang: string) {
    const map: Record<string, string> = {
      en: 'en',
      id: 'id',
      vi: 'vn',
      vn: 'vn',
      zh: 'zh',
      ch: 'zh',
      ja: 'ja',
      jp: 'ja',
      'zh-CN': 'zh',
      'zh-TW': 'zh',
    };
    const standardLang = map[lang] || lang;
    return standardLang;
  }

  private flattenJob(job: Job | null, requestedLang: string = 'en'): Job | null {
    if (!job) return null;
    const translations = job.job_posting_translations || [];
    const dbLang = this.mapLang(requestedLang);

    // 1. Try requested language (case-insensitive)
    let translation = translations.find((t) => t.lang?.toLowerCase() === dbLang.toLowerCase());

    // 2. Try English if not requested language (fallback)
    if (!translation && dbLang !== 'en') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'en');
    }

    // 3. Try Indonesian if still nothing (fallback)
    if (!translation && dbLang !== 'id') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'id');
    }

    // 4. Try Japanese if still nothing (fallback)
    if (!translation && dbLang !== 'ja') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'ja' || t.lang?.toLowerCase() === 'jp');
    }

    // 5. Use first available if still nothing
    if (!translation && translations.length > 0) {
      translation = translations[0];
    }

    if (translation) {
      // Filter out metadata fields and null/empty fields from translation
      const cleanTranslatedFields = Object.fromEntries(
        Object.entries(translation).filter(([key, v]) => {
          return !['id', 'job_posting_id', 'lang', 'created_at', 'updated_at'].includes(key) && v !== null && v !== '';
        }),
      );

      // Merge translated fields into master job object
      return { ...job, ...cleanTranslatedFields };
    }
    return job;
  }

  /**
   * Create a new job application
   */
  async createApplication(payload: CreateJobApplicationPayload): Promise<JobApplication> {
    try {
      // Validasi proteksi duplikasi: cek apakah user sudah memiliki lamaran aktif
      const finalStatuses: JobApplicationStatus[] = [
        'review_rejected',
        'coordinator_interview_rejected',
        'company_interview_rejected',
        'document_rejected',
      ];

      const existing = await this.getApplication(payload.job_id, payload.user_id);
      if (existing && !finalStatuses.includes(existing.status)) {
        throw new Error('Anda sudah memiliki lamaran aktif untuk lowongan ini.');
      }

      const insertData = {
        job_id: payload.job_id,
        user_id: payload.user_id,
        status: payload.status || 'waiting_for_review',
        path: payload.path || null,
      };

      const { data, error } = await this.supabase
        .from('job_applications')
        .insert(insertData as never)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data as unknown as JobApplication;
    } catch (error: unknown) {
      console.error('[JobApplicationService.createApplication] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Update an existing job application
   */
  async updateApplication(applicationId: string, payload: UpdateJobApplicationPayload): Promise<JobApplication> {
    try {
      const { data, error } = await this.supabase
        .from('job_applications')
        .update(payload as never)
        .eq('id', applicationId)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data as unknown as JobApplication;
    } catch (error: unknown) {
      console.error('[JobApplicationService.updateApplication] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Update application status
   */
  async updateStatus(applicationId: string, status: JobApplicationStatus): Promise<JobApplication> {
    return this.updateApplication(applicationId, { status });
  }

  /**
   * Check if user has already applied for a job
   */
  async hasApplied(jobId: string, userId: string): Promise<boolean> {
    try {
      const application = await this.getApplication(jobId, userId);
      return !!application;
    } catch (error) {
      console.error('[JobApplicationService.hasApplied] Error:', error);
      return false;
    }
  }

  /**
   * Apply for a job (create application with bottom path)
   */
  async applyForJob(jobId: string, userId: string): Promise<JobApplication> {
    return this.createApplication({
      job_id: jobId,
      user_id: userId,
      status: 'waiting_for_review',
      path: 'bottom',
    });
  }

  /**
   * Upload file to storage
   * Bucket: Uploads, Path: jobs/userId/filename
   */
  async uploadFile(file: File, userId: string): Promise<string> {
    try {
      const fileExt = file.name.split('.').pop();
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(7);
      const fileName = `${timestamp}_${randomStr}.${fileExt}`;
      const filePath = `jobs/${userId}/${fileName}`;

      const { error: uploadError } = await this.supabase.storage.from('Uploads').upload(filePath, file);

      if (uploadError) throw new Error(uploadError.message);

      return filePath;
    } catch (error: unknown) {
      console.error('[JobApplicationService.uploadFile] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Create application files record
   */
  async createApplicationFiles(payload: CreateApplicationFilesPayload): Promise<ApplicationFiles> {
    try {
      const { data, error } = await this.supabase
        .from('application_files')
        .insert(payload as never)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data as unknown as ApplicationFiles;
    } catch (error: unknown) {
      console.error('[JobApplicationService.createApplicationFiles] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Apply for a job with files
   * Creates job_application and application_files records, uploads files to storage
   */
  async applyForJobWithFiles(params: {
    jobId: string;
    userId: string;
    cvFile?: File | null;
    cvOption: 'upload' | 'generate' | 'existing';
    generatedCvPath?: string | null;
    diplomaFile?: File | null;
    languageFile?: File | null;
    sswFile?: File | null;
    visaFile?: File | null;
    visaExpiryDate?: string | null;
  }): Promise<{ application: JobApplication; applicationFiles: ApplicationFiles }> {
    try {
      // 1. Create job application
      const application = await this.createApplication({
        job_id: params.jobId,
        user_id: params.userId,
        status: 'waiting_for_review',
        path: 'bottom',
      });

      // 2. Upload files and get paths
      const filesPayload: CreateApplicationFilesPayload = {
        application_id: application.id,
      };

      // Handle CV
      if (params.cvOption === 'upload' && params.cvFile) {
        const cvPath = await this.uploadFile(params.cvFile, params.userId);
        filesPayload.cv = cvPath;
      } else if (params.cvOption === 'generate') {
        filesPayload.cv_generated = 'pending';
      } else if (params.cvOption === 'existing') {
        // Fetch profile to get existing CV or generated CV path
        const { data: profile, error: profileError } = await this.supabase
          .from('profiles')
          .select('cv, generated_cv')
          .eq('id', params.userId)
          .single();

        if (profileError) {
          console.error('[JobApplicationService.applyForJobWithFiles] Error fetching profile:', profileError);
          throw new Error('Failed to retrieve existing CV from profile');
        }

        const typedProfile = profile as unknown as { cv?: string | null; generated_cv?: string | null };
        const existingGeneratedCv = params.generatedCvPath || typedProfile?.generated_cv;
        const existingManualCv = typedProfile?.cv;

        if (existingGeneratedCv) {
          filesPayload.cv_generated = existingGeneratedCv;
        } else if (existingManualCv) {
          filesPayload.cv = existingManualCv;
        } else {
          throw new Error('No existing CV found in profile');
        }
      }

      // Upload diploma/highest degree
      if (params.diplomaFile) {
        const diplomaPath = await this.uploadFile(params.diplomaFile, params.userId);
        filesPayload.highest_degree = diplomaPath;
      }

      // Upload language certificate
      if (params.languageFile) {
        const languagePath = await this.uploadFile(params.languageFile, params.userId);
        filesPayload.language_certificate = languagePath;
      }

      // Upload SSW certificate
      if (params.sswFile) {
        const sswPath = await this.uploadFile(params.sswFile, params.userId);
        filesPayload.ssw_certificate = sswPath;
      }

      // 3. Create application files record
      const applicationFiles = await this.createApplicationFiles(filesPayload);

      // 4. Update profile with Visa details if provided
      if (params.visaFile && params.visaExpiryDate) {
        const visaPath = await this.uploadFile(params.visaFile, params.userId);

        const { error: profileError } = await this.supabase
          .from('profiles')
          .update({
            visa_file: visaPath,
            visa_expiry_date: params.visaExpiryDate,
            visa_status: 'Valid',
            visa_alert_30_sent: false,
          } as never)
          .eq('id', params.userId);

        if (profileError) {
          console.error('[JobApplicationService.applyForJobWithFiles] Error updating profile visa:', profileError);
        }
      }

      return { application, applicationFiles };
    } catch (error) {
      console.error('[JobApplicationService.applyForJobWithFiles] Error:', error);
      throw error;
    }
  }

  /**
   * Get application files by application_id
   */
  async getApplicationFiles(applicationId: string): Promise<ApplicationFiles | null> {
    try {
      const { data, error } = await this.supabase
        .from('application_files')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw new Error(error.message);
      }
      return data as ApplicationFiles | null;
    } catch (error: unknown) {
      console.error('[JobApplicationService.getApplicationFiles] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Update application files record
   */
  async updateApplicationFiles(
    applicationId: string,
    payload: Partial<Omit<ApplicationFiles, 'id' | 'application_id' | 'created_at' | 'updated_at'>>,
  ): Promise<ApplicationFiles> {
    try {
      const { data, error } = await this.supabase
        .from('application_files')
        .update(payload as never)
        .eq('application_id', applicationId)
        .select()
        .maybeSingle();

      if (error) throw new Error(error.message);

      if (!data) {
        // If record doesn't exist, create it
        const { data: newData, error: insertError } = await this.supabase
          .from('application_files')
          .insert({
            application_id: applicationId,
            ...payload,
          } as never)
          .select()
          .single();

        if (insertError) throw new Error(insertError.message);
        return newData as unknown as ApplicationFiles;
      }

      return data as unknown as ApplicationFiles;
    } catch (error: unknown) {
      console.error('[JobApplicationService.updateApplicationFiles] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Upload offer price payment proof
   * 1. Upload file to storage
   * 2. Update payment_upload column in application_files
   * 3. Update status to upload_document in job_applications
   */
  async uploadOfferPricePayment(params: {
    jobId: string;
    userId: string;
    file: File;
  }): Promise<{ application: JobApplication; applicationFiles: ApplicationFiles }> {
    try {
      // 1. Get the existing application
      const application = await this.getApplication(params.jobId, params.userId);
      if (!application) {
        throw new Error('Application not found');
      }

      // 2. Upload file to storage
      const filePath = await this.uploadFile(params.file, params.userId);

      // 3. Update payment_upload in application_files
      const applicationFiles = await this.updateApplicationFiles(application.id, {
        payment_upload: filePath,
      });

      // 4. Update status to upload_document in job_applications
      const updatedApplication = await this.updateStatus(application.id, 'upload_document');

      return { application: updatedApplication, applicationFiles };
    } catch (error) {
      console.error('[JobApplicationService.uploadOfferPricePayment] Error:', error);
      throw error;
    }
  }

  /**
   * Upload document preparation files
   * Updates application_files with new documents and changes status to goto_japan
   * Note: If ssw_certificate, language_certificate, or cv already exist in application_files, use those
   */
  async uploadDocumentPreparation(params: {
    jobId: string;
    userId: string;
    passportFile?: File | null;
    passportPhotoFile?: File | null;
    transcriptFile?: File | null;
    degreeFile?: File | null;
    sswFile?: File | null;
    languageFile?: File | null;
    cvFile?: File | null;
  }): Promise<{ application: JobApplication; applicationFiles: ApplicationFiles }> {
    try {
      // 1. Get the existing application
      const application = await this.getApplication(params.jobId, params.userId);
      if (!application) {
        throw new Error('Application not found');
      }

      // 3. Prepare update payload
      const updatePayload: Partial<Omit<ApplicationFiles, 'id' | 'application_id' | 'created_at' | 'updated_at'>> = {};

      // Upload passport document
      if (params.passportFile) {
        const passportPath = await this.uploadFile(params.passportFile, params.userId);
        updatePayload.passport_document = passportPath;
      }

      // Upload passport photo
      if (params.passportPhotoFile) {
        const passportPhotoPath = await this.uploadFile(params.passportPhotoFile, params.userId);
        updatePayload.passport_photo = passportPhotoPath;
      }

      // Upload academic transcript
      if (params.transcriptFile) {
        const transcriptPath = await this.uploadFile(params.transcriptFile, params.userId);
        updatePayload.transcript = transcriptPath;
      }

      // Upload highest degree certificate
      if (params.degreeFile) {
        const degreePath = await this.uploadFile(params.degreeFile, params.userId);
        updatePayload.highest_degree = degreePath;
      }

      // SSW Certificate
      if (params.sswFile) {
        const sswPath = await this.uploadFile(params.sswFile, params.userId);
        updatePayload.ssw_certificate = sswPath;
      }

      // Language Certificate
      if (params.languageFile) {
        const languagePath = await this.uploadFile(params.languageFile, params.userId);
        updatePayload.language_certificate = languagePath;
      }

      // CV
      if (params.cvFile) {
        const cvPath = await this.uploadFile(params.cvFile, params.userId);
        updatePayload.cv = cvPath;
      }

      // 4. Update application files
      const applicationFiles = await this.updateApplicationFiles(application.id, updatePayload);

      // 5. Update status back to document_review and clear note in job_applications
      const updatedApplication = await this.updateApplication(application.id, {
        status: 'document_review',
        note: null, // Clear the correction note
      });

      return { application: updatedApplication, applicationFiles };
    } catch (error) {
      console.error('[JobApplicationService.uploadDocumentPreparation] Error:', error);
      throw error;
    }
  }

  /**
   * Assign interview reservation
   */
  async assignInterviewReservation(params: {
    userId: string;
    applicationId: string;
    date: string;
    startTime: string;
  }): Promise<JobApplication> {
    try {
      // 1. Generate unique room name for Jitsi: kb-interview-[user_id]-[timestamp(YYYYMMDD)]
      const timestamp = format(new Date(), 'yyyyMMdd');
      const roomName = `kb-interview-${params.userId}-${timestamp}`;

      // 2. Hit the RPC to create the reservation record
      const { error: rpcError } = await this.supabase.rpc(
        'assign_interview_reservation' as never,
        {
          p_user_id: params.userId,
          p_job_application_id: params.applicationId,
          p_date: params.date,
          p_start_time: params.startTime,
        } as never,
      );

      if (rpcError) throw new Error(rpcError.message);

      // 3. Update the reservation record with the room_name
      const { error: updateError } = await this.supabase
        .from('interview_reservation')
        .update({ room_name: roomName } as never)
        .eq('job_application_id', params.applicationId);

      if (updateError) {
        console.warn('[JobApplicationService.assignInterviewReservation] Failed to update room_name:', updateError);
      }

      // 4. Update application status
      return await this.updateStatus(params.applicationId, 'coordinator_interview_scheduled');
    } catch (error) {
      console.error('[JobApplicationService.assignInterviewReservation] Error:', error);
      throw error;
    }
  }

  /**
   * Get interview reservation by application_id
   */
  async getInterviewReservation(
    applicationId: string,
  ): Promise<{ date: string; start_time: string; room_name: string | null } | null> {
    try {
      const { data, error } = await this.supabase
        .from('interview_reservation')
        .select('date, start_time, room_name')
        .eq('job_application_id', applicationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw new Error(error.message);
      }
      return data;
    } catch (error: unknown) {
      console.error('[JobApplicationService.getInterviewReservation] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Get company interview reservation by application_id
   */
  async getCompanyInterviewReservation(applicationId: string): Promise<CompanyInterviewReservation | null> {
    try {
      const { data, error } = await this.supabase
        .from('company_interview_reservation')
        .select('*')
        .eq('job_application_id', applicationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw new Error(error.message);
      }
      return data as CompanyInterviewReservation | null;
    } catch (error: unknown) {
      console.error('[JobApplicationService.getCompanyInterviewReservation] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Create Xendit Payment Invoice via Edge Function
   */
  async createPaymentInvoice(applicationId: string): Promise<{ payment_url: string }> {
    try {
      const { data, error } = await this.supabase.functions.invoke('payment/create-invoice', {
        body: { application_id: applicationId },
      });

      if (error) throw new Error(error.message);
      return data.data;
    } catch (error: unknown) {
      console.error('[JobApplicationService.createPaymentInvoice] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Get active master bank accounts for manual transfer
   */
  async getMasterBankAccounts(): Promise<MasterBankAccount[]> {
    try {
      const { data, error } = await this.supabase
        .from('master_bank_accounts' as never)
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw new Error(error.message);
      return (data || []) as unknown as MasterBankAccount[];
    } catch (error: unknown) {
      console.error('[JobApplicationService.getMasterBankAccounts] Error:', error);
      return [];
    }
  }

  /**
   * Upload manual payment proof and update job application status
   */
  async uploadPaymentProof(params: {
    applicationId: string;
    userId: string;
    proofFile: File;
  }): Promise<{ proofUrl: string }> {
    try {
      // 1. Upload proof file to storage
      const proofPath = await this.uploadFile(params.proofFile, params.userId);

      // 2. Update job_applications record with payment proof
      const now = new Date().toISOString();
      const { error: appError } = await this.supabase
        .from('job_applications')
        .update({
          payment_status: 'pending_verification',
          payment_proof_url: proofPath,
          payment_proof_uploaded_at: now,
          payment_rejection_note: null,
        } as never)
        .eq('id', params.applicationId);

      if (appError) throw new Error(appError.message);

      // 3. Upsert or update application_files payment_upload field for backward compatibility
      const { data: existingFiles } = await this.supabase
        .from('application_files')
        .select('id')
        .eq('application_id', params.applicationId)
        .maybeSingle();

      const typedExisting = existingFiles as unknown as { id: string } | null;

      if (typedExisting?.id) {
        await this.supabase
          .from('application_files')
          .update({ payment_upload: proofPath } as never)
          .eq('id', typedExisting.id);
      } else {
        await this.supabase.from('application_files').insert({
          application_id: params.applicationId,
          payment_upload: proofPath,
        } as never);
      }

      return { proofUrl: proofPath };
    } catch (error: unknown) {
      console.error('[JobApplicationService.uploadPaymentProof] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Submit job application with CV auto-attachment and Japanese language & SSW skills certificates
   */
  async submitApplicationWithCertificates(payload: {
    jobId: string;
    userId: string;
    cvFile?: File | null;
    cvOption: 'upload' | 'generate';
    languageFile?: File | null;
    sswFile?: File | null;
  }): Promise<{ application: JobApplication; files: ApplicationFiles }> {
    try {
      const { data: appData, error: appError } = await this.supabase
        .from('job_applications')
        .insert({
          job_id: payload.jobId,
          user_id: payload.userId,
          status: 'waiting_for_review',
        } as never)
        .select()
        .single();

      if (appError) throw new Error(appError.message);

      const typedAppData = appData as unknown as { id: string };
      const applicationId = typedAppData.id;
      const fileRecords: Partial<CreateApplicationFilesPayload> = {
        application_id: applicationId,
      };

      if (payload.cvOption === 'upload' && payload.cvFile) {
        const cvPath = await this.uploadFile(payload.cvFile, payload.userId);
        fileRecords.cv = cvPath;
      } else if (payload.cvOption === 'generate') {
        const { data: profData } = await this.supabase
          .from('profiles')
          .select('generated_cv')
          .eq('id', payload.userId)
          .maybeSingle();
        const typedProfData = profData as unknown as { generated_cv: string | null } | null;
        fileRecords.cv_generated = typedProfData?.generated_cv || 'generated';
      }

      if (payload.languageFile) {
        const langPath = await this.uploadFile(payload.languageFile, payload.userId);
        fileRecords.language_certificate = langPath;
      }

      if (payload.sswFile) {
        const sswPath = await this.uploadFile(payload.sswFile, payload.userId);
        fileRecords.ssw_certificate = sswPath;
      }

      const { data: fileData, error: fileError } = await this.supabase
        .from('application_files')
        .upsert(fileRecords as never)
        .select()
        .single();

      if (fileError) throw new Error(fileError.message);

      return {
        application: appData as unknown as JobApplication,
        files: fileData as unknown as ApplicationFiles,
      };
    } catch (error: unknown) {
      console.error('[JobApplicationService.submitApplicationWithCertificates] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }

  /**
   * Upload post-approval departure preparation documents (Passport, Photo, MCU, Degree, Resident Card)
   */
  async uploadPostApprovalDocuments(payload: {
    applicationId: string;
    userId: string;
    passportFile?: File | null;
    passportPhotoFile?: File | null;
    mcuFile?: File | null;
    residentCardFile?: File | null;
    degreeFile?: File | null;
    isGotoJapanStage?: boolean;
  }): Promise<{ success: boolean; status: JobApplicationStatus }> {
    try {
      const updateFiles: Record<string, string> = {};

      if (payload.passportFile) {
        updateFiles.passport_document = await this.uploadFile(payload.passportFile, payload.userId);
      }
      if (payload.passportPhotoFile) {
        updateFiles.passport_photo = await this.uploadFile(payload.passportPhotoFile, payload.userId);
      }
      if (payload.mcuFile) {
        updateFiles.medical_checkup = await this.uploadFile(payload.mcuFile, payload.userId);
      }
      if (payload.residentCardFile) {
        updateFiles.resident_card = await this.uploadFile(payload.residentCardFile, payload.userId);
      }
      if (payload.degreeFile) {
        updateFiles.highest_degree = await this.uploadFile(payload.degreeFile, payload.userId);
      }

      if (Object.keys(updateFiles).length > 0) {
        await this.supabase
          .from('application_files')
          .update(updateFiles as never)
          .eq('application_id', payload.applicationId);
      }

      const targetStatus: JobApplicationStatus = payload.isGotoJapanStage ? 'goto_japan' : 'document_review';

      const { error: appError } = await this.supabase
        .from('job_applications')
        .update({
          status: targetStatus,
          updated_at: new Date().toISOString(),
        } as never)
        .eq('id', payload.applicationId);

      if (appError) throw new Error(appError.message);

      return { success: true, status: targetStatus };
    } catch (error: unknown) {
      console.error('[JobApplicationService.uploadPostApprovalDocuments] Error:', error);
      throw error instanceof Error ? error : new Error((error as { message?: string })?.message || String(error));
    }
  }
}
