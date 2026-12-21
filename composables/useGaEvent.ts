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

export const useGaEvent = (eventName: string, params: Record<string, unknown> = {}) => {
  if (import.meta.client && typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, params);
  }
};
