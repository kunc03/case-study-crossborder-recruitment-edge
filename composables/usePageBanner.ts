import { computed } from 'vue';
import { useAsyncData, useState } from '#app';
import { getImageUrl } from '~/composables/useSupabase';
import { PageBannerService, type PageBanner, type PageBannerKey } from '~/services/pageBanner';

const pageBannerService = new PageBannerService();

// Same rule as the DB constraint: only our own storage folder is accepted
const BANNER_PATH = /^page-banners\/[A-Za-z0-9._-]+\.(webp|png|jpe?g)$/;

/**
 * Background banner per halaman yang diatur dari admin panel (tabel `page_banner`).
 *
 * `imageUrl` = '' (kosong) → halaman WAJIB memakai tampilan default (seperti sebelumnya). Terjadi jika:
 *   - belum ada data / gambar dikosongkan di admin
 *   - banner dinonaktifkan di admin
 *   - tabel belum ada / request error
 *   - file gambar gagal dimuat (404, dihapus, dsb.)
 */
export const usePageBanner = (pageKey: PageBannerKey) => {
  const { data } = useAsyncData<PageBanner | null>(`page-banner-${pageKey}`, async () => {
    try {
      const { data: banner, error } = await pageBannerService.getActiveByKey(pageKey);
      if (error) {
        console.error(`Error fetching page banner (${pageKey}):`, error);
        return null;
      }
      return (banner as PageBanner | null) ?? null;
    } catch (err) {
      console.error(`Error fetching page banner (${pageKey}):`, err);
      return null;
    }
  });

  // Gambar gagal dimuat di browser → kembali ke tampilan default
  const failedUrl = useState<string>(`page-banner-failed-${pageKey}`, () => '');

  const resolvedUrl = computed(() => {
    const banner = data.value;
    const path = banner?.image?.trim();
    if (!banner || !banner.is_active || !path || !BANNER_PATH.test(path)) return '';
    return getImageUrl(path);
  });

  const imageUrl = computed(() =>
    resolvedUrl.value && resolvedUrl.value !== failedUrl.value ? resolvedUrl.value : '',
  );

  const overlayOpacity = computed(() => {
    const value = Number(data.value?.overlay_opacity);
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.85;
  });

  const onImageError = () => {
    failedUrl.value = resolvedUrl.value;
  };

  return { banner: data, imageUrl, overlayOpacity, onImageError };
};
