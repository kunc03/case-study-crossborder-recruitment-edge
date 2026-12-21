<script setup lang="ts">
const guideStore = useGuideStore();
const { locale } = useI18n();

// Fetch once for SSR
const { refresh } = await useAsyncData('guides-list', async () => {
  await guideStore.fetchGuides(locale.value);
  return guideStore.guides;
});

// Watch for locale changes on client side
watch(locale, () => {
  refresh();
});
</script>

<template>
  <div>
    <GlobalHeroSection :title="$t('guides.breadcrumb')" class="md:mb-10" />
    <div id="guides-list" class="container mx-auto w-full max-w-[1241px] px-4 pt-4 pb-40">
      <div class="flex flex-col gap-7 lg:flex-row">
        <div class="flex-1 lg:basis-[74%]">
          <PagesGuidesList />
        </div>
      </div>
    </div>
  </div>
</template>
