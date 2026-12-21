/* eslint-disable @typescript-eslint/no-explicit-any --
   Supabase tables used here (user_documents, master_document_types) have no generated types yet. */
export interface UserDocument {
  id: string;
  user_id: string;
  document_name: string;
  original_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  step_context: string;
  created_at: string;
  updated_at: string;
  download_url?: string;
}

export interface DocumentApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- used as a static namespace across the app
export class DocumentService {
  private static get supabase() {
    return useSupabase();
  }

  /**
   * Mengambil daftar seluruh dokumen user yang telah diunggah
   */
  static async getDocuments(stepContext?: string): Promise<UserDocument[]> {
    try {
      let query = this.supabase.from('user_documents').select('*').order('created_at', { ascending: false });

      if (stepContext) {
        query = query.eq('step_context', stepContext);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).map((doc: any) => {
        const { data: urlData } = this.supabase.storage.from('Uploads').getPublicUrl(doc.file_path);
        return {
          ...doc,
          download_url: urlData?.publicUrl || '',
        };
      });
    } catch (error) {
      console.warn('[DocumentService.getDocuments] Supabase direct query failed, trying API fallback:', error);
      try {
        const queryParam = stepContext ? `?step_context=${encodeURIComponent(stepContext)}` : '';
        const response = await useFetchApi<DocumentApiResponse<UserDocument[]>>(
          'GET',
          `/api/v1/documents${queryParam}`,
        );
        return response?.data || [];
      } catch (apiErr) {
        console.error('[DocumentService.getDocuments] Final error:', apiErr);
        return [];
      }
    }
  }

  /**
   * Mengunggah satu berkas dokumen langsung ke Supabase Storage & user_documents table
   */
  static async uploadDocument(documentName: string, file: File, stepContext = 'general'): Promise<UserDocument> {
    try {
      const authStore = useAuthStore();
      const userId = authStore.user?.id;
      if (!userId) {
        throw new Error('User belum terautentikasi.');
      }

      const fileExt = file.name.split('.').pop() || 'pdf';
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const filePath = `documents/${userId}/${stepContext}/${timestamp}_${randomStr}.${fileExt}`;

      // 1. Upload ke Storage Bucket 'Uploads'
      const { error: uploadError } = await this.supabase.storage
        .from('Uploads')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Gagal mengunggah file ke storage: ${uploadError.message}`);
      }

      const { data: docRecord, error: dbError } = await (this.supabase.from('user_documents') as any)
        .insert({
          user_id: userId,
          document_name: documentName,
          original_name: file.name,
          file_path: filePath,
          file_size: file.size,
          mime_type: file.type || 'application/octet-stream',
          step_context: stepContext,
        })
        .select()
        .single();

      if (dbError) {
        throw new Error(`Gagal menyimpan data dokumen: ${dbError.message}`);
      }

      const { data: urlData } = this.supabase.storage.from('Uploads').getPublicUrl(filePath);

      return {
        ...(docRecord as UserDocument),
        download_url: urlData?.publicUrl || '',
      };
    } catch (error: unknown) {
      console.error('[DocumentService.uploadDocument] Error:', error);
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  /**
   * Menghapus dokumen berdasarkan ID (pembersihan record dan fisik storage)
   */
  static async deleteDocument(documentId: string): Promise<void> {
    try {
      // Ambil file_path sebelum dihapus
      const { data: doc } = await (this.supabase.from('user_documents') as any)
        .select('file_path')
        .eq('id', documentId)
        .maybeSingle();

      if (doc && (doc as { file_path?: string }).file_path) {
        await this.supabase.storage.from('Uploads').remove([(doc as { file_path: string }).file_path]);
      }

      const { error: deleteError } = await this.supabase.from('user_documents').delete().eq('id', documentId);

      if (deleteError) {
        throw deleteError;
      }
    } catch (error) {
      console.error('[DocumentService.deleteDocument] Error:', error);
      throw error;
    }
  }

  /**
   * Mengambil master daftar tipe dokumen yang tersedia secara dinamis langsung dari Supabase
   * Mengambil nama dan deskripsi sesuai bahasa yang aktif jika tersedia di tabel translasi
   */
  static async getDocumentTypes(
    stepContext?: string,
    currentLang?: string,
  ): Promise<{ id: string; raw_name: string; name: string; description?: string }[]> {
    try {
      const raw = (currentLang || 'id').toLowerCase();
      const langMap: Record<string, string> = {
        ja: 'jp',
        jp: 'jp',
        zh: 'ch',
        ch: 'ch',
        vi: 'vn',
        vn: 'vn',
        en: 'en',
        id: 'id',
      };
      const targetLang = langMap[raw] || 'id';

      let query = (this.supabase.from('master_document_types') as any)
        .select(
          'id, name, description, step_contexts, sort_order, master_document_types_translation(lang, name, description)',
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (stepContext) {
        query = query.contains('step_contexts', [stepContext]);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data.map((d: any) => {
          const trans = Array.isArray(d.master_document_types_translation)
            ? d.master_document_types_translation.find((t: any) => t.lang === targetLang)
            : null;

          return {
            id: d.id,
            raw_name: d.name,
            name: trans?.name || d.name,
            description: trans?.description || d.description,
          };
        });
      }

      throw error || new Error('No master document types found');
    } catch (error) {
      console.warn('[DocumentService.getDocumentTypes] Fallback for stepContext:', stepContext, error);

      // Step 3: Apply Job (Sertifikat Bahasa Jepang & Sertifikat Keahlian yang Dimiliki)
      if (stepContext === 'initial_apply') {
        return [
          { id: '1', raw_name: 'Sertifikat Bahasa Jepang', name: 'Sertifikat Bahasa Jepang' },
          { id: '2', raw_name: 'Sertifikat Keahlian', name: 'Sertifikat Keahlian' },
        ];
      }

      // Step 10: Document Upload (Sertifikat Bahasa Jepang, Sertifikat Keahlian, MCU, Paspor, Data Diri)
      if (stepContext === 'document_preparation') {
        return [
          { id: '1', raw_name: 'Sertifikat Bahasa Jepang', name: 'Sertifikat Bahasa Jepang' },
          { id: '2', raw_name: 'Sertifikat Keahlian', name: 'Sertifikat Keahlian' },
          { id: '3', raw_name: 'MCU (Medical Check Up)', name: 'MCU (Medical Check Up)' },
          { id: '4', raw_name: 'Paspor', name: 'Paspor' },
          { id: '5', raw_name: 'Data Diri (KTP / KK / Akta)', name: 'Data Diri (KTP / KK / Akta)' },
        ];
      }

      // Step 11: Go to Japan (Sertifikat Bahasa Jepang, Sertifikat Keahlian, MCU, Paspor, Data Diri, Resident Card)
      if (stepContext === 'goto_japan') {
        return [
          { id: '1', raw_name: 'Sertifikat Bahasa Jepang', name: 'Sertifikat Bahasa Jepang' },
          { id: '2', raw_name: 'Sertifikat Keahlian', name: 'Sertifikat Keahlian' },
          { id: '3', raw_name: 'MCU (Medical Check Up)', name: 'MCU (Medical Check Up)' },
          { id: '4', raw_name: 'Paspor', name: 'Paspor' },
          { id: '5', raw_name: 'Data Diri (KTP / KK / Akta)', name: 'Data Diri (KTP / KK / Akta)' },
          { id: '6', raw_name: 'Resident Card (Zairyu Card)', name: 'Resident Card (Zairyu Card)' },
        ];
      }

      return [
        { id: '1', raw_name: 'Sertifikat Bahasa Jepang', name: 'Sertifikat Bahasa Jepang' },
        { id: '2', raw_name: 'Sertifikat Keahlian', name: 'Sertifikat Keahlian' },
        { id: '3', raw_name: 'MCU (Medical Check Up)', name: 'MCU (Medical Check Up)' },
        { id: '4', raw_name: 'Paspor', name: 'Paspor' },
        { id: '5', raw_name: 'Data Diri (KTP / KK / Akta)', name: 'Data Diri (KTP / KK / Akta)' },
        { id: '6', raw_name: 'Resident Card (Zairyu Card)', name: 'Resident Card (Zairyu Card)' },
      ];
    }
  }
}
