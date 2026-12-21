export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.client) {
    const setLocale = nuxtApp.$setLocale as (_code: string) => Promise<void>;
    const i18n = nuxtApp.$i18n as { locale: { value: string } };
    const locale = i18n.locale;

    const isGeoDetected = useCookie('i18n_geo_detected', {
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });

    if (!isGeoDetected.value) {
      fetch('/api/geo')
        .then((res) => res.json())
        .then((data: { country_code?: string }) => {
          let targetLocale = 'en';
          if (data.country_code === 'ID') targetLocale = 'id';
          else if (data.country_code === 'VN') targetLocale = 'vi';
          else if (data.country_code === 'JP') targetLocale = 'ja';
          else if (data.country_code === 'CN') targetLocale = 'zh';

          if (locale.value !== targetLocale) {
            setLocale(targetLocale);
          }
          isGeoDetected.value = 'true';
        })
        .catch(() => {
          isGeoDetected.value = 'true';
        });
    }
  }
});
