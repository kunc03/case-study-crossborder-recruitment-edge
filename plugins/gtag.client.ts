declare global {
  interface Window {
    gtag?: (
      command: 'config' | 'event' | 'js' | string,
      targetId: string | Date,
      config?: Record<string, unknown>,
    ) => void;
    dataLayer?: unknown[];
  }
}

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const gaId = (config.public.GA_MEASUREMENT_ID as string) || '';

  // Telemetry disabled in local showcase mode unless GA_MEASUREMENT_ID is explicitly provided
  if (!gaId) return;

  useHead({
    script: [
      {
        src: `https://www.googletagmanager.com/gtag/js?id=${gaId}`,
        async: true,
      },
      {
        innerHTML: `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}');
        `,
        type: 'text/javascript',
      },
    ],
  });
});
