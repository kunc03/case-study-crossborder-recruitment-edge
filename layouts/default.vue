<script setup lang="ts">
const authStore = useAuthStore();
const landingPage = useLandingPageStore();
const { locale } = useI18n();

await landingPage.getLandingPage(locale.value);

watch(locale, (newLocale) => {
  landingPage.getLandingPage(newLocale);
});

if (authStore.isAuthenticated) {
  authStore.getProfile();
}
</script>

<template>
  <div class="w-full">
    <GlobalHeader />
    <div class="bg-neutral-0">
      <slot></slot>
    </div>
    <GlobalFooter />
    <GlobalContactLauncher has-chat />
    <PToast />
  </div>
</template>

<style scoped></style>
