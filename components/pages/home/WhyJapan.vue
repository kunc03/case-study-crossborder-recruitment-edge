<script lang="ts" setup>
const landingPageService = useLandingPageStore();
const { getWhyJapan } = landingPageService;
const { whyJapan, landingPage } = storeToRefs(landingPageService);

onMounted(() => {});
</script>

<template>
  <div class="mx-auto w-full max-w-[1241px] px-4 !py-10 md:pt-10 md:pb-20">
    <div class="mb-4 text-center">
      <h3
        class="wysiwyg-content !text-[26px] font-extrabold md:!text-[32px]"
        v-html="landingPage?.why_kakehashi_title || $t('home.why_japan.title')"
      ></h3>
      <div
        v-if="landingPage?.why_kakehashi_subtitle"
        class="wysiwyg-content mx-auto mt-2 max-w-2xl text-sm font-medium text-gray-700 md:text-lg"
        v-html="landingPage?.why_kakehashi_subtitle"
      ></div>
    </div>
    <div class="overflow-x-auto">
      <div class="mt-10 grid min-w-[2400px] grid-cols-8 gap-x-5 gap-y-6 md:min-w-auto md:grid-cols-3 xl:grid-cols-4">
        <PagesHomeCardWhyJapan v-for="item in whyJapan" :key="item.id" :data="item" />
      </div>
    </div>
  </div>
</template>
