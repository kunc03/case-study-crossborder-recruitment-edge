<script lang="ts" setup>
const newsStore = useNewsStore();

onMounted(() => {
  newsStore.setCountry('list-news', '');
  newsStore.fetchRecentNews();
});

const recentNews = computed(() => newsStore.recentNews.slice(0, 4));
</script>

<template>
  <div class="py-8">
    <!-- Header -->
    <div class="mb-6 flex items-center justify-between">
      <h2 class="text-[32px] font-extrabold text-gray-900">{{ $t('home.news.title') }}</h2>
      <NuxtLink
        to="/news"
        class="text-primary-500 hover:text-primary-600 inline-flex items-center gap-2 font-semibold transition-colors"
      >
        {{ $t('home.news.see_more') }}
        <IconArrowRight />
      </NuxtLink>
    </div>

    <!-- News Cards - swipeable on mobile, grid on desktop -->
    <div
      v-if="recentNews.length > 0"
      class="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:overflow-x-visible"
    >
      <PagesNewsItem v-for="item in recentNews" :key="item.slug" :data="item" class="min-w-[280px] lg:min-w-0" />
    </div>

    <div v-else class="flex flex-col items-center justify-center py-16 text-neutral-500">
      <p class="text-lg font-semibold">{{ $t('home.news.no_news') }}</p>
    </div>
  </div>
</template>

<style scoped></style>
