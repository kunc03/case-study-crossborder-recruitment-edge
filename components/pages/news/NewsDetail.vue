<script setup lang="ts">
import { format } from 'date-fns';
const newsStore = useNewsStore();

const news = computed(() => newsStore.newsDetail);

const copied = ref(false);

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch (err) {
    console.error('Failed to copy: ', err);
  }
};

const publishedDate = computed(() => {
  if (!news.value?.publishedat) return '-';
  return format(new Date(news.value?.publishedat), 'dd MMM yyyy');
});
</script>

<template>
  <div>
    <img
      :src="getImageUrl(news?.image)"
      alt="main content image"
      class="h-[500px] w-full object-cover"
      loading="lazy"
    />

    <div class="mt-4 flex items-start justify-between">
      <p class="mt-4 mr-4 text-base font-semibold sm:text-[28px]">
        {{ news?.title }}
      </p>
      <div class="hidden min-w-[110px] justify-end sm:flex">
        <button
          type="button"
          class="text-primary-500 flex cursor-pointer items-center gap-2 py-2 font-semibold"
          @click="copyLink"
        >
          {{ copied ? 'Copied!' : 'Share' }}
          <IconShare class="h-7 w-7" />
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1 sm:my-6 sm:gap-3">
      <div class="flex w-full justify-between sm:w-auto">
        <div class="mr-3 flex flex-wrap items-center gap-2 text-sm text-gray-500 md:text-base">
          <span>By {{ news?.publishedby }}</span>
          <span class="pb-1 text-3xl text-gray-200 md:inline">•</span>
          <span>{{ publishedDate }}</span>
        </div>
        <button
          type="button"
          class="text-primary-500 flex cursor-pointer items-center gap-2 py-2 text-base font-semibold sm:hidden"
          @click="copyLink"
        >
          {{ copied ? 'Copied!' : 'Share' }}
          <IconShare class="h-6 w-6" />
        </button>
      </div>

      <div class="mb-5 flex flex-wrap gap-3 sm:mb-0">
        <NuxtLink
          v-for="(cat, i) in news?.news_category_relations"
          :key="i"
          :to="`/news?category=${cat.news_categories?.name}`"
          class="rounded-full bg-[#96D70133] px-4 py-1 text-xs font-semibold text-[#78AB02] md:px-6 md:py-2 md:text-sm"
        >
          {{ cat.news_categories?.name }}
        </NuxtLink>
        <NuxtLink
          v-if="news?.country"
          :to="`/news?country=${news?.country}`"
          class="rounded-full bg-[#0081DC33] px-4 py-1 text-xs font-semibold text-[#0081DC] md:px-6 md:py-2 md:text-sm"
        >
          {{ news?.country }}
        </NuxtLink>
      </div>
    </div>

    <div class="mx-auto max-w-4xl">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="article-content" v-html="news?.content"></div>
    </div>
  </div>
</template>
