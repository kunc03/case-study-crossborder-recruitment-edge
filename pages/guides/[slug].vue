<script setup lang="ts">
const route = useRoute();
const guideStore = useGuideStore();
const { locale } = useI18n();

const slug = route.params.slug as string;

// Fetch once for SSR
const { refresh } = await useAsyncData(`guide-${slug}`, async () => {
  await guideStore.fetchGuidesBySlug(slug, locale.value);
  return guideStore.guidesDetail;
});

// Watch for locale changes on client side
watch(locale, () => {
  refresh();
});

useHead({
  title: computed(() => guideStore.guidesDetail?.title || 'Guide Detail'),
});
</script>

<template>
  <div class="container mx-auto w-full max-w-[1241px] px-4">
    <div class="flex items-center gap-1 pt-10 pb-6 text-sm text-gray-600">
      <NuxtLink to="/guides">
        <PButton variant="outlined" class="border-primary rounded-xl border px-2.5 py-2.5 font-semibold">
          <IconArrowLeft class="h-3 w-5 sm:h-5" />
        </PButton>
      </NuxtLink>
      <NuxtLink to="/guides" class="ml-2 font-light hover:underline">{{ $t('guides.breadcrumb') }}</NuxtLink>
      <span class="font-light">/</span>
      <span class="text-primary-500 line-clamp-1 font-semibold">{{ guideStore.guidesDetail?.title }} </span>
    </div>
    <div class="flex items-center justify-center lg:flex-row">
      <div class="lg:basis-[74%]">
        <PagesGuidesGuideDetail :show-category="false" />
      </div>
    </div>

    <div class="mt-8">
      <PagesGuidesOtherGuide />
    </div>
  </div>
</template>
