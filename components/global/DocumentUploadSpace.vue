<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useToast } from 'primevue/usetoast';
import { DocumentService, type UserDocument } from '~/services/document';

interface Props {
  stepContext?: string;
  stepInstruction?: string;
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  stepContext: 'general',
  stepInstruction: '',
  title: '',
});

const { t, locale } = useI18n();
const toast = useToast();

export interface DocumentTypeOption {
  rawName: string;
  label: string;
}

// Dokumen types state (dimuat dinamis dari API / database)
const documentTypeOptions = ref<DocumentTypeOption[]>([]);
const isLoadingTypes = ref(false);

// Helper untuk menampilkan label terjemahan dokumen
const getLocalizedDocTypeName = (rawName: string): string => {
  const found = documentTypeOptions.value.find((opt) => opt.rawName === rawName);
  if (found) return found.label;

  const map: Record<string, string> = {
    'Sertifikat Bahasa Jepang': t('apply_job.document_upload.types.japanese_cert'),
    'Sertifikat Keahlian': t('apply_job.document_upload.types.skill_cert'),
    'MCU (Medical Check Up)': t('apply_job.document_upload.types.mcu'),
    Paspor: t('apply_job.document_upload.types.passport'),
    'Data Diri (KTP / KK / Akta)': t('apply_job.document_upload.types.identity'),
    'Resident Card (Zairyu Card)': t('apply_job.document_upload.types.resident_card'),
    'Dokumen Lainnya': t('apply_job.document_upload.types.other'),
  };
  return map[rawName] || rawName;
};

const fetchDocumentTypes = async () => {
  isLoadingTypes.value = true;
  try {
    const types = await DocumentService.getDocumentTypes(props.stepContext, locale.value);
    const options: DocumentTypeOption[] = types.map((t) => ({
      rawName: t.raw_name || t.name,
      label: t.name || t.raw_name,
    }));

    // Tambahkan 'Dokumen Lainnya' dengan translasi dinamis
    const otherLabel = t('apply_job.document_upload.types.other') || 'Dokumen Lainnya';
    if (!options.some((o) => o.rawName === 'Dokumen Lainnya')) {
      options.push({
        rawName: 'Dokumen Lainnya',
        label: otherLabel,
      });
    }

    documentTypeOptions.value = options;
  } catch (err) {
    console.error('Failed to fetch document types:', err);
    let fallbackNames: string[] = [];
    if (props.stepContext === 'initial_apply') {
      fallbackNames = ['Sertifikat Bahasa Jepang', 'Sertifikat Keahlian', 'Dokumen Lainnya'];
    } else if (props.stepContext === 'document_preparation') {
      fallbackNames = [
        'Sertifikat Bahasa Jepang',
        'Sertifikat Keahlian',
        'MCU (Medical Check Up)',
        'Paspor',
        'Data Diri (KTP / KK / Akta)',
        'Dokumen Lainnya',
      ];
    } else if (props.stepContext === 'goto_japan') {
      fallbackNames = [
        'Sertifikat Bahasa Jepang',
        'Sertifikat Keahlian',
        'MCU (Medical Check Up)',
        'Paspor',
        'Data Diri (KTP / KK / Akta)',
        'Resident Card (Zairyu Card)',
        'Dokumen Lainnya',
      ];
    } else {
      fallbackNames = [
        'Sertifikat Bahasa Jepang',
        'Sertifikat Keahlian',
        'MCU (Medical Check Up)',
        'Paspor',
        'Data Diri (KTP / KK / Akta)',
        'Resident Card (Zairyu Card)',
        'Dokumen Lainnya',
      ];
    }
    documentTypeOptions.value = fallbackNames.map((name) => ({
      rawName: name,
      label: name === 'Dokumen Lainnya' ? t('apply_job.document_upload.types.other') || name : name,
    }));
  } finally {
    isLoadingTypes.value = false;
  }
};

watch(
  () => locale.value,
  () => {
    fetchDocumentTypes();
  },
);

// Computed localized title dan instruction berdasarkan stepContext
const displayTitle = computed(() => {
  if (props.title) return props.title;
  if (props.stepContext === 'initial_apply') {
    return t('apply_job.document_upload.step_titles.initial_apply');
  }
  if (props.stepContext === 'document_preparation') {
    return t('apply_job.document_upload.step_titles.document_preparation');
  }
  if (props.stepContext === 'goto_japan') {
    return t('apply_job.document_upload.step_titles.goto_japan');
  }
  return t('apply_job.document_upload.default_title');
});

const displayInstruction = computed(() => {
  if (props.stepInstruction) return props.stepInstruction;
  if (props.stepContext === 'initial_apply') {
    return t('apply_job.document_upload.step_instructions.initial_apply');
  }
  if (props.stepContext === 'document_preparation') {
    return t('apply_job.document_upload.step_instructions.document_preparation');
  }
  if (props.stepContext === 'goto_japan') {
    return t('apply_job.document_upload.step_instructions.goto_japan');
  }
  return '';
});

// State Form Upload
const selectedDocType = ref<string>('');
const customDocName = ref<string>('');
const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isUploading = ref(false);
const isLoading = ref(false);

// State List Dokumen
const documents = ref<UserDocument[]>([]);

// State Dialog Konfirmasi Hapus
const deleteDialogVisible = ref(false);
const docToDelete = ref<UserDocument | null>(null);
const isDeleting = ref(false);

// Batasan Format & Ukuran
const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const effectiveDocumentName = computed(() => {
  if (selectedDocType.value === 'Dokumen Lainnya') {
    return customDocName.value.trim();
  }
  return selectedDocType.value.trim();
});

const isFormValid = computed(() => {
  if (!effectiveDocumentName.value) return false;
  if (!selectedFile.value) return false;
  return true;
});

const formattedFileSize = (bytes: number): string => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (dateStr: string): string => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

const fetchDocuments = async () => {
  isLoading.value = true;
  try {
    documents.value = await DocumentService.getDocuments(props.stepContext);
  } catch (error) {
    console.error('Failed to fetch documents:', error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchDocumentTypes();
  fetchDocuments();
});

const validateAndSetFile = (file: File | null | undefined) => {
  if (!file) return;

  const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_EXTENSIONS.includes(fileExtension) && !ALLOWED_TYPES.includes(file.type)) {
    toast.add({
      severity: 'warn',
      summary: 'Format Tidak Diizinkan',
      detail: 'Hanya format PDF, JPG, atau PNG yang diperbolehkan.',
      life: 4000,
    });
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    toast.add({
      severity: 'warn',
      summary: 'Ukuran Melebihi Batas',
      detail: `Ukuran file (${formattedFileSize(file.size)}) melebihi batas maksimal 5 MB.`,
      life: 4000,
    });
    return;
  }

  selectedFile.value = file;
};

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  validateAndSetFile(file);
  target.value = '';
};

const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = false;
};

const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  isDragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  validateAndSetFile(file);
};

const clearSelectedFile = () => {
  selectedFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

const triggerBrowse = () => {
  fileInputRef.value?.click();
};

const handleUpload = async () => {
  const docName = effectiveDocumentName.value;

  if (!docName) {
    toast.add({
      severity: 'warn',
      summary: 'Pilih Jenis Dokumen',
      detail: 'Silakan pilih jenis dokumen atau isi nama dokumen lainnya terlebih dahulu.',
      life: 3000,
    });
    return;
  }

  if (!selectedFile.value) {
    toast.add({
      severity: 'warn',
      summary: 'Pilih Berkas',
      detail: 'Silakan letakkan atau pilih file yang ingin diunggah.',
      life: 3000,
    });
    return;
  }

  isUploading.value = true;
  try {
    const newDoc = await DocumentService.uploadDocument(docName, selectedFile.value, props.stepContext);

    documents.value.unshift(newDoc);

    // Reset Form untuk berkas berikutnya
    selectedDocType.value = '';
    customDocName.value = '';
    clearSelectedFile();

    toast.add({
      severity: 'success',
      summary: 'Upload Berhasil',
      detail: `Dokumen "${newDoc.document_name}" berhasil disimpan. Anda dapat mengunggah file berikutnya.`,
      life: 3000,
    });
  } catch (error: unknown) {
    console.error('Upload document failed:', error);
    toast.add({
      severity: 'error',
      summary: 'Upload Gagal',
      detail: (error as { message?: string } | null)?.message || 'Terjadi kesalahan saat mengunggah file.',
      life: 4000,
    });
  } finally {
    isUploading.value = false;
  }
};

const confirmDelete = (doc: UserDocument) => {
  docToDelete.value = doc;
  deleteDialogVisible.value = true;
};

const cancelDelete = () => {
  deleteDialogVisible.value = false;
  docToDelete.value = null;
};

const executeDelete = async () => {
  if (!docToDelete.value) return;

  isDeleting.value = true;
  const targetId = docToDelete.value.id;
  const docName = docToDelete.value.document_name;

  try {
    await DocumentService.deleteDocument(targetId);
    documents.value = documents.value.filter((d) => d.id !== targetId);

    toast.add({
      severity: 'success',
      summary: 'Dokumen Dihapus',
      detail: `Dokumen "${docName}" berhasil dihapus secara permanen.`,
      life: 3000,
    });
    deleteDialogVisible.value = false;
    docToDelete.value = null;
  } catch (error: unknown) {
    console.error('Delete document failed:', error);
    toast.add({
      severity: 'error',
      summary: 'Gagal Menghapus',
      detail: (error as { message?: string } | null)?.message || 'Tidak dapat menghapus dokumen saat ini.',
      life: 4000,
    });
  } finally {
    isDeleting.value = false;
  }
};

const openDocument = (url?: string) => {
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    toast.add({
      severity: 'info',
      summary: 'URL Tidak Tersedia',
      detail: 'Tautan dokumen tidak ditemukan.',
      life: 2500,
    });
  }
};
</script>

<template>
  <div class="space-y-5 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-7">
    <!-- Header Space Upload -->
    <div class="flex items-center justify-between border-b border-gray-100 pb-3">
      <h3 class="text-base font-bold text-gray-900 sm:text-lg">
        {{ displayTitle }}
      </h3>
      <span
        class="inline-flex items-center rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700"
      >
        {{ t('apply_job.document_upload.uploaded_count', { count: documents.length }) }}
      </span>
    </div>

    <!-- Dinamika Catatan Sesuai Alur/Step (Minimalis) -->
    <div
      v-if="displayInstruction"
      class="animate-fade-in flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900"
    >
      <svg class="h-4 w-4 shrink-0 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <p class="text-xs font-medium text-amber-900">
        <strong class="font-bold">{{ t('apply_job.document_upload.required_note') }}</strong> {{ displayInstruction }}
      </p>
    </div>

    <!-- Upload Area & Form Dropdown (Minimalis) -->
    <div class="space-y-4 rounded-2xl border border-gray-200/90 bg-gray-50/70 p-5">
      <!-- 1. Sleek Minimalist Drag and Drop Box -->
      <div
        class="relative cursor-pointer rounded-xl border-2 border-dashed bg-white p-6 text-center transition-all select-none"
        :class="[
          isDragging
            ? 'border-blue-500 bg-blue-50/50'
            : selectedFile
              ? 'border-emerald-400 bg-emerald-50/20'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50/50',
        ]"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        @drop="handleDrop"
        @click="triggerBrowse"
      >
        <input
          ref="fileInputRef"
          type="file"
          class="hidden"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          @change="handleFileSelect"
        />

        <!-- Kondisi Belum Ada File -->
        <div v-if="!selectedFile" class="flex flex-col items-center justify-center space-y-2 py-2">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>
          <p class="text-sm font-semibold text-gray-700">
            {{ t('apply_job.document_upload.drag_drop_text') }}
            <span class="text-blue-600 underline">{{ t('apply_job.document_upload.browse_text') }}</span>
          </p>
          <p class="text-[11px] text-gray-400">
            {{ t('apply_job.document_upload.file_specs') }}
          </p>
        </div>

        <!-- Kondisi Ketika File Terpilih Siap Upload -->
        <div v-else class="flex flex-col items-center justify-between gap-4 p-2 sm:flex-row" @click.stop>
          <div class="flex items-center gap-3.5 text-left">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-sm"
              :class="
                selectedFile.type.includes('pdf')
                  ? 'border border-red-200 bg-red-50 text-red-600'
                  : 'border border-blue-200 bg-blue-50 text-blue-600'
              "
            >
              <svg
                v-if="selectedFile.type.includes('pdf')"
                class="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <svg v-else class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <p class="line-clamp-1 text-xs font-bold text-gray-900 sm:text-sm">
                {{ selectedFile.name }}
              </p>
              <p class="mt-0.5 text-xs text-gray-500">
                {{ formattedFileSize(selectedFile.size) }} &bull; {{ t('apply_job.document_upload.file_ready') }}
              </p>
            </div>
          </div>

          <div class="flex w-full items-center justify-end gap-2 sm:w-auto">
            <button
              type="button"
              class="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600"
              @click="clearSelectedFile"
            >
              {{ t('apply_job.document_upload.change_file') }}
            </button>
          </div>
        </div>
      </div>

      <!-- 2. Di bawah drag: Dropdown Jenis Document (Localized) -->
      <div class="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
        <div class="space-y-1.5">
          <label class="block text-xs font-bold text-gray-700">
            {{ t('apply_job.document_upload.select_type_label') }} <span class="text-red-500">*</span>
          </label>
          <select
            v-model="selectedDocType"
            :disabled="isUploading || isLoadingTypes"
            class="w-full cursor-pointer rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs font-medium text-gray-800 transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-100"
          >
            <option value="" disabled selected>
              {{
                isLoadingTypes
                  ? t('apply_job.document_upload.loading_types')
                  : t('apply_job.document_upload.select_type_placeholder')
              }}
            </option>
            <option v-for="opt in documentTypeOptions" :key="opt.rawName" :value="opt.rawName">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div v-if="selectedDocType === 'Dokumen Lainnya'" class="animate-fade-in space-y-1.5">
          <label class="block text-xs font-bold text-gray-700">
            {{ t('apply_job.document_upload.other_doc_name_label') }} <span class="text-red-500">*</span>
          </label>
          <input
            v-model="customDocName"
            type="text"
            :placeholder="t('apply_job.document_upload.other_doc_name_placeholder')"
            :disabled="isUploading"
            class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs font-medium text-gray-800 transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-100"
          />
        </div>
      </div>

      <!-- Tombol Aksi Upload -->
      <div class="flex justify-end pt-1">
        <button
          type="button"
          :disabled="isUploading || !isFormValid"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          @click="handleUpload"
        >
          <svg v-if="isUploading" class="mr-2 -ml-1 h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
          {{ isUploading ? t('apply_job.document_upload.uploading_btn') : t('apply_job.document_upload.upload_btn') }}
        </button>
      </div>
    </div>

    <!-- 3. Tabel Dokumen Yang Sudah Di-upload -->
    <div class="space-y-3 pt-2">
      <div class="flex items-center justify-between">
        <h4 class="flex items-center gap-2 text-sm font-bold text-gray-800">
          <svg class="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          {{ t('apply_job.document_upload.table_title') }}
        </h4>
        <span class="text-xs text-gray-500">
          {{ t('apply_job.document_upload.total_files', { count: documents.length }) }}
        </span>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="py-8 text-center">
        <div class="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
        <p class="mt-2 text-xs text-gray-500">{{ t('apply_job.document_upload.loading_files') }}</p>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="documents.length === 0"
        class="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-4 py-10 text-center"
      >
        <svg class="mx-auto mb-2 h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p class="text-sm font-medium text-gray-600">{{ t('apply_job.document_upload.empty_title') }}</p>
        <p class="mt-1 text-xs text-gray-400">
          {{ t('apply_job.document_upload.empty_desc') }}
        </p>
      </div>

      <!-- Tabel Dokumen: Name, View, Delete -->
      <div v-else class="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-xs">
        <table class="w-full divide-y divide-gray-200 text-left text-xs text-gray-600">
          <thead class="bg-gray-50/90 text-[11px] font-semibold tracking-wider text-gray-700 uppercase">
            <tr>
              <th scope="col" class="px-4 py-3">{{ t('apply_job.document_upload.th_name') }}</th>
              <th scope="col" class="px-4 py-3 text-center">{{ t('apply_job.document_upload.th_view') }}</th>
              <th scope="col" class="px-4 py-3 text-center">{{ t('apply_job.document_upload.th_delete') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 bg-white">
            <tr v-for="doc in documents" :key="doc.id" class="transition-colors hover:bg-blue-50/40">
              <!-- Name (Dokumen & Original File) -->
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-2xs"
                    :class="
                      doc.mime_type.includes('pdf')
                        ? 'border border-red-100 bg-red-50 text-red-600'
                        : 'border border-blue-100 bg-blue-50 text-blue-600'
                    "
                  >
                    <svg
                      v-if="doc.mime_type.includes('pdf')"
                      class="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p class="text-xs font-bold text-gray-900">{{ getLocalizedDocTypeName(doc.document_name) }}</p>
                    <p
                      class="mt-0.5 max-w-xs truncate text-[11px] text-gray-400 md:max-w-md"
                      :title="doc.original_name"
                    >
                      {{ doc.original_name }} &bull; {{ formattedFileSize(doc.file_size) }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- View Document -->
              <td class="px-4 py-3.5 text-center whitespace-nowrap">
                <button
                  type="button"
                  :title="t('apply_job.document_upload.btn_view')"
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                  @click="openDocument(doc.download_url)"
                >
                  <svg class="h-3.5 w-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                  {{ t('apply_job.document_upload.btn_view') }}
                </button>
              </td>

              <!-- Delete -->
              <td class="px-4 py-3.5 text-center whitespace-nowrap">
                <button
                  type="button"
                  :title="t('apply_job.document_upload.btn_delete_title')"
                  class="cursor-pointer rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  @click="confirmDelete(doc)"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Konfirmasi Hapus Dokumen -->
    <PDialog
      v-model:visible="deleteDialogVisible"
      modal
      :header="t('apply_job.document_upload.modal_delete_title')"
      :style="{ width: '420px', maxWidth: '90vw' }"
      :closable="!isDeleting"
    >
      <div class="space-y-4 pt-2">
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div>
            <p class="text-sm font-semibold text-gray-900">
              {{ t('apply_job.document_upload.modal_delete_desc') }}
            </p>
            <p class="mt-1 text-xs text-gray-500">
              {{
                t('apply_job.document_upload.modal_delete_subdesc', {
                  name: docToDelete ? getLocalizedDocTypeName(docToDelete.document_name) : '',
                })
              }}
            </p>
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-gray-100 pt-2">
          <button
            type="button"
            :disabled="isDeleting"
            class="rounded-lg bg-gray-100 px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200"
            @click="cancelDelete"
          >
            {{ t('apply_job.document_upload.modal_cancel') }}
          </button>
          <button
            type="button"
            :disabled="isDeleting"
            class="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            @click="executeDelete"
          >
            <svg v-if="isDeleting" class="h-3.5 w-3.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {{
              isDeleting ? t('apply_job.document_upload.modal_deleting') : t('apply_job.document_upload.modal_confirm')
            }}
          </button>
        </div>
      </div>
    </PDialog>
  </div>
</template>
