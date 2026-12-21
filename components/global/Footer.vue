<script setup lang="ts">
import { useSupabase, getImageUrl } from '~/composables/useSupabase';
import { useToast } from 'primevue/usetoast';

const landingPageStore = useLandingPageStore();
const { landingPage } = storeToRefs(landingPageStore);
const { t, locale } = useI18n();
const supabase = useSupabase();
const toast = useToast();

const subscribeEmail = ref('');
const subscribeConsent = ref(false);
const isSubscribing = ref(false);

const emailInput = ref<HTMLInputElement | null>(null);
const consentInput = ref<HTMLInputElement | null>(null);
const emailError = ref('');
const consentError = ref('');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hide the tooltip as soon as the user fixes the field
watch(subscribeEmail, () => (emailError.value = ''));
watch(subscribeConsent, () => (consentError.value = ''));

const validateSubscribe = () => {
  emailError.value = '';
  consentError.value = '';
  const email = subscribeEmail.value.trim();

  if (!email) {
    emailError.value = t('footer.newsletter.errors.email_required');
    emailInput.value?.focus();
    return false;
  }
  if (!EMAIL_PATTERN.test(email)) {
    emailError.value = t('footer.newsletter.errors.email_invalid');
    emailInput.value?.focus();
    return false;
  }
  if (!subscribeConsent.value) {
    consentError.value = t('footer.newsletter.errors.consent_required');
    consentInput.value?.focus();
    return false;
  }
  return true;
};

const handleSubscribe = async () => {
  if (!validateSubscribe()) return;
  subscribeEmail.value = subscribeEmail.value.trim();

  isSubscribing.value = true;
  try {
    const { data: existing, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('status')
      .eq('email', subscribeEmail.value)
      .single();

    if (existing) {
      if (existing.status === 'subscribed') {
        toast.add({
          severity: 'info',
          summary: 'Notice',
          detail: t('footer.newsletter.errors.already_subscribed'),
          life: 3000,
        });
        isSubscribing.value = false;
        return;
      } else {
        // Upsert to resubscribe
        const { error: updateError } = await supabase
          .from('newsletter_subscribers')
          .update({ status: 'subscribed', unsubscribed_at: null })
          .eq('email', subscribeEmail.value);

        if (updateError) throw updateError;
      }
    } else {
      // Insert new
      const { error: insertError } = await supabase
        .from('newsletter_subscribers')
        .insert([{ email: subscribeEmail.value, source_page: 'footer' }]);

      if (insertError) {
        if (insertError.code === '23505') {
          // unique violation
          toast.add({
            severity: 'info',
            summary: 'Notice',
            detail: t('footer.newsletter.errors.already_subscribed'),
            life: 3000,
          });
          isSubscribing.value = false;
          return;
        }
        throw insertError;
      }
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: t('footer.newsletter.success'),
      life: 3000,
    });
    subscribeEmail.value = '';
    subscribeConsent.value = false;
  } catch (error) {
    console.error('Error subscribing:', error);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('footer.newsletter.errors.subscribe_failed'),
      life: 3000,
    });
  } finally {
    isSubscribing.value = false;
  }
};

const getLangCode = (localeCode: string): string => {
  const map: Record<string, string> = {
    en: 'en',
    id: 'id',
    vi: 'vn',
    zh: 'ch',
  };
  return map[localeCode] || localeCode;
};

const { data: companyProfile } = await useAsyncData(
  'footerCompanyProfile',
  async () => {
    const { data: baseData } = await supabase.from('company_profiles').select('id, business_permit').single();

    if (!baseData) return null;

    if (locale.value === 'ja') {
      return baseData;
    }

    const langCode = getLangCode(locale.value);
    const { data: translation } = await supabase
      .from('company_profiles_translation')
      .select('business_permit')
      .eq('company_profiles_id', baseData.id)
      .eq('lang', langCode)
      .maybeSingle();

    if (translation && translation.business_permit && translation.business_permit.length > 0) {
      return {
        ...baseData,
        business_permit: translation.business_permit,
      };
    }

    return baseData;
  },
  { watch: [locale] },
);

const socials = computed(() => [
  {
    label: 'Facebook',
    href: landingPage.value?.facebook,
    path: 'M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.8c-.3 0-1.3-.2-2.4-.2-2.6 0-4.3 1.6-4.3 4.4v2.5H7.4v3.3h2.8V22h3.3z',
  },
  {
    label: 'X',
    href: landingPage.value?.x,
    path: 'M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.2 4.7H5.4l11.3 14.5z',
  },
  {
    label: 'YouTube',
    href: landingPage.value?.youtube,
    path: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z',
  },
  {
    label: 'LinkedIn',
    href: landingPage.value?.linkedin,
    path: 'M4.9 8.6H8.2V19H4.9V8.6zM6.5 3.6a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM10.2 8.6h3.1v1.4h.1c.4-.8 1.5-1.7 3.1-1.7 3.3 0 3.9 2.2 3.9 5V19H17v-5c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6V19h-3.3V8.6z',
  },
  {
    label: 'Instagram',
    href: landingPage.value?.instagram_url,
    path: 'M12 7.4A4.6 4.6 0 1 0 12 16.6 4.6 4.6 0 0 0 12 7.4zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm5.9-7.8a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21 8.6c-.1-1.5-.4-2.8-1.5-3.9S17 3.1 15.5 3C14 3 10 3 8.5 3c-1.5.1-2.8.4-3.9 1.5S3.1 7 3 8.5C3 10 3 14 3 15.5c.1 1.5.4 2.8 1.5 3.9S7 21 8.5 21c1.5.1 5.5.1 7 0 1.5-.1 2.8-.4 3.9-1.5s1.4-2.4 1.5-3.9c.1-1.5.1-5.5.1-6.9zM19.2 17a3 3 0 0 1-1.7 1.7c-1.2.5-4 .4-5.5.4s-4.3.1-5.5-.4A3 3 0 0 1 4.8 17c-.5-1.2-.4-4-.4-5s-.1-3.8.4-5A3 3 0 0 1 6.5 5.3c1.2-.5 4-.4 5.5-.4s4.3-.1 5.5.4A3 3 0 0 1 19.2 7c.5 1.2.4 4 .4 5s.1 3.8-.4 5z',
  },
]);

const navGroups = computed(() => [
  {
    title: t('footer.explore'),
    links: [
      { to: '/', label: t('footer.home') },
      { to: '/about', label: t('footer.about') },
      { to: '/company-news', label: t('footer.news') },
      { to: '/faq', label: t('footer.faq') },
    ],
  },
  {
    title: t('footer.help'),
    links: [
      { to: '/inquiry', label: t('footer.contact_us') },
      { to: '/privacy-policy', label: t('footer.privacy') },
      { to: '/terms-and-condition', label: t('footer.terms') },
    ],
  },
]);

const phoneHref = computed(() => {
  const digits = (landingPage.value?.phone || '').replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : undefined;
});
</script>

<template>
  <footer
    class="relative w-full overflow-hidden bg-gradient-to-b from-[#00bfcb] via-[#00b0bc] to-[#0098a1] font-sans text-white"
  >
    <!-- Decorative dashed rings -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -top-[230px] -left-[230px] h-[420px] w-[420px] rounded-full border-2 border-dashed border-white/30"
    ></div>
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -right-[90px] bottom-[90px] hidden h-[260px] w-[260px] rounded-full border-2 border-dashed border-white/20 sm:block"
    ></div>

    <div class="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
      <!-- Main row -->
      <div
        class="grid grid-cols-1 gap-9 pt-12 pb-10 sm:grid-cols-2 sm:gap-10 md:pt-16 lg:grid-cols-[1.1fr_1.2fr_1.15fr] lg:gap-14 lg:pt-[72px] lg:pb-14"
      >
        <!-- Brand -->
        <div>
          <NuxtLink to="/" aria-label="Kakehashi" class="inline-block">
            <img
              :src="getImageUrl(landingPage?.footer_logo || '')"
              class="-mt-1.5 -ml-1 h-24 w-24 object-contain md:h-[104px] md:w-[104px]"
              alt="Kakehashi logo"
            />
          </NuxtLink>
          <p class="mt-4 max-w-[300px] text-[15px] leading-relaxed font-medium">{{ $t('footer.tagline') }}</p>
          <ul class="mt-6 flex flex-wrap gap-2.5" aria-label="Social media">
            <li v-for="s in socials" :key="s.label">
              <NuxtLink
                :href="s.href || '#'"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="s.label"
                class="grid h-10 w-10 place-items-center rounded-full bg-white text-[#0098a1] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0c2b36] hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <svg viewBox="0 0 24 24" class="h-[19px] w-[19px] fill-current" aria-hidden="true">
                  <path :d="s.path" />
                </svg>
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Links -->
        <nav class="grid grid-cols-2 gap-4 sm:gap-7" aria-label="Footer">
          <div v-for="group in navGroups" :key="group.title">
            <h3
              class="mb-4 flex items-center gap-2.5 text-[12.5px] font-extrabold tracking-[0.12em] uppercase after:h-0.5 after:w-9 after:shrink-0 after:rounded after:bg-white/70"
            >
              {{ group.title }}
            </h3>
            <ul class="grid gap-1">
              <li v-for="link in group.links" :key="link.to">
                <NuxtLink
                  :to="link.to"
                  class="group inline-flex items-center gap-2 py-1.5 text-[14.5px] font-semibold transition-transform duration-200 hover:translate-x-1 md:text-[15.5px]"
                >
                  <span
                    class="h-1.5 w-1.5 shrink-0 rounded-full bg-white/70 transition group-hover:scale-150 group-hover:bg-white"
                  ></span>
                  {{ link.label }}
                </NuxtLink>
              </li>
            </ul>
          </div>
        </nav>

        <!-- Contact card -->
        <section
          aria-labelledby="footer-contact"
          class="rounded-3xl bg-white p-5 text-gray-700 shadow-[0_30px_50px_-30px_rgba(0,60,66,0.65)] sm:col-span-2 sm:p-7 lg:col-span-1"
        >
          <h3 id="footer-contact" class="mb-5 text-2xl leading-tight font-extrabold text-[#0098a1]">お問い合わせ</h3>

          <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
            <li class="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3">
              <span class="grid h-9 w-9 place-items-center rounded-full bg-[#e6f8f9] p-2 text-[#0098a1]">
                <IconMail class="h-full w-full" />
              </span>
              <div>
                <small class="block text-[11.5px] font-bold tracking-wider text-gray-500 uppercase">Email</small>
                <a
                  :href="`mailto:${landingPage?.email || 'contact@kakehashi-bridge.example'}`"
                  class="block text-[14.5px] leading-normal font-semibold break-words text-gray-800 hover:text-[#0098a1]"
                  >{{ landingPage?.email || 'contact@kakehashi-bridge.example' }}</a
                >
              </div>
            </li>
            <li class="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3">
              <span class="grid h-9 w-9 place-items-center rounded-full bg-[#e6f8f9] p-2 text-[#0098a1]">
                <IconCall class="h-full w-full" />
              </span>
              <div>
                <small class="block text-[11.5px] font-bold tracking-wider text-gray-500 uppercase">{{
                  $t('footer.labels.phone')
                }}</small>
                <a
                  :href="phoneHref"
                  class="block text-[14.5px] leading-normal font-semibold text-gray-800 hover:text-[#0098a1]"
                  >{{ landingPage?.phone || '(414) 678 - 5892' }}</a
                >
              </div>
            </li>
            <li class="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3">
              <span class="grid h-9 w-9 place-items-center rounded-full bg-[#e6f8f9] p-2 text-[#0098a1]">
                <IconLine class="h-full w-full" />
              </span>
              <div>
                <small class="block text-[11.5px] font-bold tracking-wider text-gray-500 uppercase">LINE ID</small>
                <span class="block text-[14.5px] leading-normal font-semibold break-words text-gray-800">{{
                  landingPage?.line || 'kakehashi_support'
                }}</span>
              </div>
            </li>
            <li class="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3">
              <span class="grid h-9 w-9 place-items-center rounded-full bg-[#e6f8f9] p-2 text-[#0098a1]">
                <IconMarker class="h-full w-full" />
              </span>
              <div>
                <small class="block text-[11.5px] font-bold tracking-wider text-gray-500 uppercase">{{
                  $t('footer.labels.address')
                }}</small>
                <div
                  class="wysiwyg-content text-[14.5px] leading-normal font-semibold break-words text-gray-800"
                  v-html="landingPage?.address || '794 Mcallister St San Francisco, 94102'"
                ></div>
              </div>
            </li>
          </ul>

          <div class="mt-5 flex items-center gap-4 border-t border-dashed border-gray-300 pt-4">
            <img
              loading="lazy"
              :src="landingPage?.line_qr ? getImageUrl(landingPage.line_qr) : '/images/qr-code.svg'"
              alt="LINE QR Code"
              class="h-[84px] w-[84px] shrink-0 rounded-lg border border-gray-200 bg-white object-cover p-0.5"
            />
            <p class="text-[13px] leading-normal font-medium text-gray-600">
              <b class="mb-0.5 block text-sm text-gray-800">{{ $t('footer.line.button') }}</b>
              {{ $t('footer.line.text') }}
            </p>
          </div>
        </section>
      </div>

      <!-- Newsletter -->
      <div
        class="grid grid-cols-1 items-center gap-6 rounded-3xl border border-white/30 bg-white/15 px-5 py-6 backdrop-blur-sm sm:px-8 sm:py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-10"
      >
        <div>
          <h3 class="text-[22px] leading-snug font-extrabold sm:text-2xl lg:text-[26px]">
            {{ landingPage?.apply_title || landingPage?.cta_title || $t('footer.newsletter.title') }}
          </h3>
          <div
            class="wysiwyg-content mt-2 max-w-[480px] text-[14px] leading-relaxed font-medium !text-white/90 sm:text-[14.5px] [&_*]:!text-inherit [&_p]:!mb-0"
            v-html="landingPage?.apply_subtitle || landingPage?.cta_subtitle || $t('footer.newsletter.description')"
          ></div>
        </div>

        <form class="grid w-full gap-3" novalidate @submit.prevent="handleSubscribe">
          <!-- Mobile: input & button stacked as two equal pills. sm+: merged into one pill -->
          <div
            class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-2 sm:rounded-full sm:bg-white sm:p-1.5 sm:shadow-[0_14px_26px_-16px_rgba(0,60,66,0.6)] sm:focus-within:ring-3 sm:focus-within:ring-white/60"
          >
            <div class="relative min-w-0 flex-1">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-gray-400"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <input
                ref="emailInput"
                v-model="subscribeEmail"
                type="email"
                inputmode="email"
                autocomplete="email"
                :aria-label="$t('footer.newsletter.placeholder')"
                :placeholder="$t('footer.newsletter.placeholder')"
                :disabled="isSubscribing"
                :aria-invalid="!!emailError"
                :aria-describedby="emailError ? 'footer-email-error' : undefined"
                required
                class="h-12 w-full rounded-full border-0 bg-white pr-4 pl-11 text-[15px] font-medium text-gray-800 shadow-[0_14px_26px_-16px_rgba(0,60,66,0.6)] transition outline-none placeholder:text-gray-400 focus-visible:ring-3 focus-visible:ring-white/60 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-400 sm:h-[46px] sm:bg-transparent sm:shadow-none sm:focus-visible:ring-0 sm:aria-[invalid=true]:ring-0"
              />
              <GlobalFieldTooltip id="footer-email-error" :show="!!emailError" :message="emailError" />
            </div>
            <button
              type="submit"
              :disabled="isSubscribing"
              class="inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0c2b36] px-6 text-[15px] font-bold text-white shadow-[0_14px_26px_-16px_rgba(0,30,36,0.8)] transition hover:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:h-[46px] sm:w-auto sm:text-[14.5px] sm:shadow-none sm:hover:-translate-y-px"
            >
              <i v-if="isSubscribing" class="pi pi-spinner pi-spin text-sm" aria-hidden="true"></i>
              {{ $t('footer.newsletter.button') }}
              <i v-if="!isSubscribing" class="pi pi-arrow-right text-xs sm:hidden" aria-hidden="true"></i>
            </button>
          </div>
          <label
            for="footer-consent"
            class="relative flex cursor-pointer items-start gap-2.5 pl-1 text-[13px] leading-5 font-semibold sm:items-center sm:pl-1.5"
          >
            <input
              id="footer-consent"
              ref="consentInput"
              v-model="subscribeConsent"
              type="checkbox"
              :aria-invalid="!!consentError"
              :aria-describedby="consentError ? 'footer-consent-error' : undefined"
              required
              class="peer h-5 w-5 shrink-0 cursor-pointer appearance-none rounded-md border-2 border-white bg-transparent bg-center bg-no-repeat checked:bg-white checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22%3E%3Cpath%20d=%22M3.5%208.5l3%203%206-7%22%20fill=%22none%22%20stroke=%22%230098a1%22%20stroke-width=%222.5%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22/%3E%3C/svg%3E')] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            />
            {{ $t('footer.newsletter.consent') }}
            <GlobalFieldTooltip id="footer-consent-error" :show="!!consentError" :message="consentError" />
          </label>
        </form>
      </div>

      <!-- Bottom bar -->
      <div
        class="mt-8 flex flex-col items-start gap-3 border-t border-white/30 pt-5 pr-20 pb-7 text-[13.5px] font-semibold sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:pr-24 lg:mt-10"
      >
        <span>{{ $t('footer.copyright') }}</span>
        <ul class="flex flex-wrap gap-x-5 gap-y-1.5">
          <li>
            <NuxtLink to="/privacy-policy" class="underline-offset-4 hover:underline">{{
              $t('footer.privacy')
            }}</NuxtLink>
          </li>
          <li>
            <NuxtLink to="/terms-and-condition" class="underline-offset-4 hover:underline">{{
              $t('footer.terms')
            }}</NuxtLink>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>
