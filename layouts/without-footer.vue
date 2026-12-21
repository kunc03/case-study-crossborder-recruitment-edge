<script setup lang="ts">
const landingPage = useLandingPageStore();
const { locale } = useI18n();

await landingPage.getLandingPage(locale.value);

watch(locale, (newLocale) => {
  landingPage.getLandingPage(newLocale);
});
</script>

<template>
  <div class="w-full">
    <GlobalHeader />
    <div class="min-h-[calc(100svh-70px)] bg-neutral-50 sm:min-h-[calc(100svh-81px)]">
      <slot></slot>
    </div>
    <GlobalContactLauncher />
    <PToast />
  </div>
</template>

<style scoped></style>
