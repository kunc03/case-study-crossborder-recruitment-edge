<script setup lang="ts">
import { usePageBanner } from '~/composables/usePageBanner';
const faqStore = useFaqStore();
const { locale } = useI18n();
const { imageUrl: bannerImage, overlayOpacity: bannerOverlay, onImageError: onBannerError } = usePageBanner('faq');

watch(
  locale,
  (newLocale) => {
    faqStore.getAllFaq(newLocale);
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <GlobalHeroSection
      v-if="bannerImage"
      :title="$t('faq_page.hero_title')"
      :background="bannerImage"
      :overlay-opacity="bannerOverlay"
      @image-error="onBannerError"
    />
    <GlobalHeroSection v-else :title="$t('faq_page.hero_title')" />
    <PagesFaqTableOfContent />
  </div>
</template>

<style scoped></style>
