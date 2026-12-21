import imageCompression from 'browser-image-compression';

const MAX_IMAGE_SIZE_MB = 5;
const MAX_VIDEO_SIZE_MB = 50;
const MAX_PDF_SIZE_MB = 10;

/**
 * Error messages follow the language picked in the header. This util runs
 * outside a component's setup, so it reaches i18n through the Nuxt app
 * instance; the English fallback only kicks in if i18n isn't available.
 */
const FALLBACK_MESSAGES: Record<string, string> = {
  unsupported_file: 'Unsupported file format.',
  unsupported_image: 'Unsupported image format (JPG, PNG, WEBP only).',
  compress_failed: 'Failed to compress the image.',
  unsupported_video: 'Unsupported video format (MP4, WEBM only).',
  video_too_large: 'Video is too large. Maximum {max}MB.',
  unsupported_pdf: 'Unsupported file format (PDF only).',
  pdf_too_large: 'PDF is too large. Maximum {max}MB.',
  unknown_type: 'Unknown file type.',
};

const uploadError = (key: keyof typeof FALLBACK_MESSAGES, params: Record<string, string | number> = {}): Error => {
  try {
    const i18n = useNuxtApp().$i18n as { t: (k: string, p?: Record<string, string | number>) => string };
    return new Error(i18n.t(`upload_errors.${key}`, params));
  } catch {
    const msg = FALLBACK_MESSAGES[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
    return new Error(msg);
  }
};

/**
 * Validates and auto-compresses file uploads according to business rules.
 * @param file The file or blob to upload
 * @param type The type of file ('image', 'video', 'pdf')
 * @returns The validated and potentially compressed file
 */
export const validateAndCompressFile = async (
  file: File | Blob,
  type: 'image' | 'video' | 'pdf' | 'auto',
): Promise<File | Blob> => {
  let resolvedType = type;
  if (resolvedType === 'auto') {
    if (file.type.startsWith('image/')) resolvedType = 'image';
    else if (file.type.startsWith('video/')) resolvedType = 'video';
    else if (file.type === 'application/pdf') resolvedType = 'pdf';
    else throw uploadError('unsupported_file');
  }

  if (resolvedType === 'image') {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      throw uploadError('unsupported_image');
    }

    // Auto compress and resize
    const options = {
      maxSizeMB: 2, // Auto compress target 2MB
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: 'image/webp', // Auto convert to webp
    };

    try {
      const originalFile = file instanceof File ? file : new File([file], 'image.jpg', { type: file.type });
      const compressedBlob = await imageCompression(originalFile, options);

      const fileName = file instanceof File ? file.name.replace(/\.[^/.]+$/, '.webp') : 'image.webp';
      return new File([compressedBlob], fileName, {
        type: 'image/webp',
      });
    } catch (error) {
      console.error('Compression error:', error);
      throw uploadError('compress_failed');
    }
  } else if (resolvedType === 'video') {
    const allowedTypes = ['video/mp4', 'video/webm'];
    if (!allowedTypes.includes(file.type)) {
      throw uploadError('unsupported_video');
    }
    const fileSizeMB = file.size / 1024 / 1024;
    if (fileSizeMB > MAX_VIDEO_SIZE_MB) {
      throw uploadError('video_too_large', { max: MAX_VIDEO_SIZE_MB });
    }
    return file;
  } else if (resolvedType === 'pdf') {
    if (file.type !== 'application/pdf') {
      throw uploadError('unsupported_pdf');
    }
    const fileSizeMB = file.size / 1024 / 1024;
    if (fileSizeMB > MAX_PDF_SIZE_MB) {
      throw uploadError('pdf_too_large', { max: MAX_PDF_SIZE_MB });
    }
    return file;
  }

  throw uploadError('unknown_type');
};
