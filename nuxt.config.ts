import Aura from '@primeuix/themes/aura';
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  ssr: true,
  nitro: {
    preset: process.env.VERCEL ? 'vercel' : 'node-server',
  },

  app: {
    head: {
      title: 'Kakehashi Bridge | Cross-Border Recruitment Ecosystem',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Kakehashi Bridge — Multilingual 5-locale cross-border recruitment ecosystem uniting Candidate, Employer, and Admin portals over a multi-tenant Edge API.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/images/kb-mark.svg' },
        { rel: 'alternate icon', type: 'image/x-icon', href: '/favicon.ico' },
        {
          rel: 'stylesheet',
          href: 'https://cdn.jsdelivr.net/npm/primeicons@7.0.0/primeicons.css',
        },
        {
          rel: 'stylesheet',
          href: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
        },
      ],
    },
  },

  components: [{ path: '~/components' }],

  css: ['~/assets/css/main.css', '~/assets/css/job-lists.css'],

  modules: ['@primevue/nuxt-module', '@pinia/nuxt', '@nuxtjs/i18n'],

  i18n: {
    locales: [
      { code: 'en', iso: 'en-US', file: 'en.json', name: 'English' },
      { code: 'id', iso: 'id-ID', file: 'id.json', name: 'Indonesia' },
      { code: 'vi', iso: 'vi-VN', file: 'vi.json', name: 'Vietnam' },
      { code: 'zh', iso: 'zh-CN', file: 'zh.json', name: 'China' },
      { code: 'ja', iso: 'ja-JP', file: 'ja.json', name: 'Japan' },
    ],
    defaultLocale: 'en',
    strategy: 'no_prefix',
    langDir: 'locales/',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
  },

  runtimeConfig: {
    public: {
      BASE_API: process.env.BASE_API || '/api/functions/v1/',
      API_URL: process.env.API_URL || '/api',
      ANON_KEY: process.env.ANON_KEY || 'kb-local-demo-anon-key',
      APP_NAME: process.env.NUXT_PUBLIC_APP_NAME || 'Kakehashi Bridge',
      GA_MEASUREMENT_ID: process.env.NUXT_PUBLIC_GA_MEASUREMENT_ID || '',
    },
  },

  primevue: {
    autoImport: false,
    options: {
      ripple: true,
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.app-dark',
          cssLayer: {
            name: 'primevue',
            order: 'theme, base, primevue',
          },
        },
      },
    },
    components: {
      prefix: 'p',
      include: [
        'Button',
        'Dialog',
        'InputText',
        'Select',
        'DatePicker',
        'Form',
        'Message',
        'Panel',
        'Toast',
        'SplitButton',
        'Avatar',
        'Card',
        'DataView',
        'FileUpload',
        'Dropdown',
        'InputNumber',
        'Fluid',
        'Textarea',
        'Skeleton',
        'Password',
        'Menu',
        'AutoComplete',
        'DataTable',
        'Column',
        'Tag',
        'Popover',
        'Paginator',
      ],
    },
    directives: {
      include: ['Ripple', 'Tooltip'],
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
