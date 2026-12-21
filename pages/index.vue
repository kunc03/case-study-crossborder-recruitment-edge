<script setup lang="ts">
import { PAGE } from '~/types/auth';

const authStore = useAuthStore();
const supabase = useSupabase();

const { locale } = useI18n();
const landingPageStore = useLandingPageStore();
const faqStore = useFaqStore();
const jobStore = useJobStore();

// Use useAsyncData to fetch data during SSR
await useAsyncData('home-data', async () => {
  await Promise.all([
    landingPageStore.getLandingPage(locale.value),
    landingPageStore.getProgramStats(locale.value),
    landingPageStore.getWhyJapan(locale.value),
    landingPageStore.getLandingWhyKakehashi(locale.value),
    landingPageStore.getSimpleSteps(locale.value),
    faqStore.getAllFaqOnly(locale.value),
  ]);
  return { fetched: true };
});

if (import.meta.client) {
  jobStore.fetchRecommendedJobs(locale.value);
  jobStore.fetchRecentJobs(locale.value);
}

watch(locale, async (newLocale) => {
  await Promise.all([
    landingPageStore.getLandingPage(newLocale),
    landingPageStore.getProgramStats(newLocale),
    landingPageStore.getWhyJapan(newLocale),
    landingPageStore.getLandingWhyKakehashi(newLocale),
    landingPageStore.getSimpleSteps(newLocale),
    faqStore.getAllFaqOnly(newLocale),
    jobStore.fetchRecommendedJobs(newLocale),
    jobStore.fetchRecentJobs(newLocale),
  ]);
});

onMounted(async () => {
  // Clear any stuck loading state from SSR hydration
  jobStore.clearLoading();

  if (window.location.hash) {
    const hash = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');

    if (accessToken && refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (!error && data.session) {
        const isRecovery = hash.get('type') === 'recovery';
        if (isRecovery) {
          authStore.setSession(data.session, false);
          if (authStore.viewportWidth >= 1024) {
            authStore.showModal(PAGE.UPDATE_PASSWORD);
          } else {
            await navigateTo('/update-password');
          }
        } else {
          authStore.setSession(data.session);
        }
      }

      history.replaceState(null, '', window.location.pathname);
    }
  } else {
    const { data } = await supabase.auth.getSession();

    if (data.session) {
      authStore.setSession(data.session);
    } else {
      console.log('No active session found');
    }
  }
});
</script>

<template>
  <div>
    <PagesHomeProfileIncompleteAlert />
    <PagesHomeHero />
    <!-- Why Kakehashi Section -->
    <PagesHomeWhyKakehashiSection />
    <PagesHomeJobList />
    <PagesHomeSimpleSteps />
    <PagesHomeWhyJapan />
    <PagesHomeGraph />
    <div class="mx-auto w-full max-w-[1241px] px-4">
      <PagesHomeRecentNews />
    </div>
    <!-- <PagesHomeJobRecent class="hidden md:block" /> -->
    <PagesHomeFAQ />
    <PagesHomeOurPartners />
    <div class="mx-auto w-full max-w-[1241px] px-4">
      <PagesHomeSocialMedia />
    </div>
  </div>
</template>

<style scoped></style>
