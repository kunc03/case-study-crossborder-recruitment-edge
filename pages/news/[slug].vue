<script setup lang="ts">
const newsStore = useNewsStore();
const route = useRoute();

const slug = route.params.slug as string;
newsStore.fetchNewsBySlug(slug);
</script>

<template>
  <div class="container mx-auto w-full max-w-[1241px] px-4">
    <div class="flex items-center gap-1 pt-10 pb-6 text-sm text-gray-600">
      <NuxtLink to="/news">
        <PButton variant="outlined" class="border-primary rounded-xl border px-2.5 py-2.5 font-semibold">
          <IconArrowLeft class="h-3 w-5 sm:h-5" />
        </PButton>
      </NuxtLink>
      <NuxtLink to="/news" class="ml-2 font-light hover:underline">{{ $t('header.news') }}</NuxtLink>
      <span class="font-light">/</span>
      <span class="text-primary-500 line-clamp-1 font-semibold">{{ newsStore.newsDetail?.title }} </span>
    </div>
    <div class="flex flex-col gap-7 lg:flex-row">
      <div class="flex-1 lg:basis-[74%]">
        <PagesNewsDetail />
      </div>
      <div class="space-y-6 lg:basis-[26%]">
        <!-- <PagesNewsSidebarRegister />
        <PagesNewsSidebarContact /> -->
        <PagesNewsSidebarCategory />
        <PagesNewsSidebarCountry />
      </div>
    </div>

    <div class="mt-8">
      <PagesNewsOtherNews />
    </div>
  </div>
</template>
