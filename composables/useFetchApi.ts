import { $fetch } from 'ofetch';
import type { FetchOptions, ResponseType } from 'ofetch';

let boundsTime: ReturnType<typeof setTimeout>;

const useFetchApi = async <T, R extends ResponseType = 'json'>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  url: string,
  opts: FetchOptions<R> = {},
  toast?: ReturnType<typeof import('primevue/usetoast').useToast>,
): Promise<R extends 'json' ? T : unknown> => {
  const config = useRuntimeConfig();
  const token = useCookie('token');
  const anonKey = (config.public.ANON_KEY as string) || 'kb-local-demo-anon-key';
  const baseApi = (config.public.BASE_API as string) || '/api/functions/v1/';

  const result = await $fetch(url, {
    ...opts,
    baseURL: baseApi,
    method,
    async onRequest({ options }) {
      const headers =
        options.headers instanceof Headers
          ? Object.fromEntries(options.headers.entries())
          : ((options.headers as Record<string, string> | undefined) ?? {});

      headers['Authorization'] = `Bearer ${anonKey}`;
      if (token.value) {
        headers['X-Authorization'] = `Bearer ${token.value}`;
      }
      options.headers = new Headers(headers);
    },
    onRequestError({ error }) {
      return Promise.reject(error);
    },
    async onResponse({ response }) {
      const status = response?.status;
      const data = response?._data;
      const message = data?.message?.toLowerCase?.();

      if (status === 401 || data?.error?.includes?.('token is expired') || message?.includes?.('unauthenticated')) {
        clearTimeout(boundsTime);
        boundsTime = setTimeout(() => {
          toast?.add({ severity: 'error', summary: 'Session Expired', detail: data?.message || 'Please log in again', life: 3000 });
        }, 600);

        token.value = null;
        const userCookie = useCookie('user');
        userCookie.value = null;
        if (import.meta.client) {
          localStorage.removeItem('kb-auth-session');
        }
        navigateTo('/');
        return;
      }
      return data;
    },
    onResponseError({ response }) {
      return Promise.reject(response?._data);
    },
  });

  return result as R extends 'json' ? T : unknown;
};

export default useFetchApi;
