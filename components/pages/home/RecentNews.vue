<script lang="ts" setup>
import { format } from 'date-fns';

const newsStore = useNewsStore();
const landingPageStore = useLandingPageStore();
const settings = computed(() => landingPageStore.landingPage);

onMounted(() => {
  newsStore.setCountry('list-news', '');
  newsStore.fetchRecentNews();
});

const mainRecentNews = computed(() => newsStore.recentNews[0]);
const otherRecentNews = computed(() => newsStore.recentNews.slice(1));
</script>

<template>
  <div class="py-4">
    <span class="mb-4 block text-[32px] font-extrabold"> {{ settings?.news_title || $t('home.news.title') }} </span>
    <div
      v-if="settings?.news_subtitle"
      class="wysiwyg-content mb-10 text-center font-medium md:text-left md:text-lg"
      v-html="settings.news_subtitle"
    ></div>
    <PagesNewsFilter type-news="recent-news" class="mb-10" />
    <ClientOnly>
      <div v-if="newsStore.recentNews.length > 0">
        <div class="mb-8 flex flex-col gap-8">
          <div class="grid grid-cols-12 gap-4 sm:gap-8">
            <div class="col-span-12 h-[222px] sm:col-span-7 sm:h-[430px]">
              <NuxtLink v-if="mainRecentNews?.slug" :to="`/news/${mainRecentNews.slug}`">
                <img
                  :src="getImageUrl(mainRecentNews?.image)"
                  loading="lazy"
                  alt="news cover"
                  class="h-full w-full object-cover"
                />
              </NuxtLink>
            </div>

            <div class="col-span-12 sm:col-span-5">
              <div class="mb-4 flex flex-col gap-3">
                <span class="flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-neutral-500">
                  <IconClock />
                  {{
                    mainRecentNews?.publishedat ? format(new Date(mainRecentNews?.publishedat), 'dd MMM yyyy') : '-'
                  }}</span
                >
                <div class="flex flex-nowrap items-center gap-3 overflow-hidden">
                  <NuxtLink
                    v-if="mainRecentNews?.country"
                    :to="`/news?country=${mainRecentNews?.country}`"
                    class="max-w-[120px] shrink-0 truncate rounded-full bg-[#0081DC33] px-9 py-2 text-xs font-semibold whitespace-nowrap text-[#0081DC]"
                  >
                    {{ mainRecentNews?.country }}
                  </NuxtLink>
                  <NuxtLink
                    v-for="(cat, i) in mainRecentNews?.news_category_relations?.slice(
                      0,
                      mainRecentNews?.country ? 2 : 3,
                    )"
                    :key="i"
                    :to="`/news?category=${cat.news_categories?.name}`"
                    class="max-w-[120px] shrink-0 truncate rounded-full bg-[#96D70133] px-9 py-2 text-xs font-semibold whitespace-nowrap text-[#78AB02]"
                  >
                    {{ cat.news_categories?.name }}
                  </NuxtLink>
                </div>
              </div>
              <div class="mb-3 text-sm font-medium text-neutral-500">By {{ mainRecentNews?.publishedby }}</div>
              <div class="mb-6">
                <NuxtLink v-if="mainRecentNews?.slug" :to="`/news/${mainRecentNews.slug}`">
                  <span class="mb-2 line-clamp-2 text-2xl font-bold">{{ mainRecentNews?.title }}</span>
                </NuxtLink>
                <span class="line-clamp-8 text-neutral-600">{{ extractTextFromHtml(mainRecentNews?.content) }}</span>
              </div>
              <NuxtLink :to="`/news/${mainRecentNews?.slug}`" class="p-button p-component">{{
                $t('home.news.read_more')
              }}</NuxtLink>
            </div>
          </div>
        </div>
        <div v-if="otherRecentNews.length > 0" class="flex gap-4 overflow-x-auto pb-2">
          <PagesNewsItem v-for="item in otherRecentNews" :key="item.slug" :data="item" class="basis-1/4" />
        </div>
        <div class="mt-8 hidden justify-center sm:flex">
          <NuxtLink to="/news">
            <PButton :label="$t('home.news.see_more')" variant="outlined" class="px-8 font-semibold"
          /></NuxtLink>
        </div>
      </div>

      <div v-else class="flex flex-col items-center justify-center py-16 text-neutral-500">
        <p class="text-lg font-semibold">{{ $t('home.news.no_news') }}</p>
        <p class="text-sm">{{ $t('home.news.news_fallback') }}</p>
      </div>

      <template #fallback>
        <div class="flex flex-col items-center justify-center py-16 text-neutral-500">
          <p class="text-lg font-semibold">{{ $t('home.news.title') }}</p>
          <div class="mt-4 h-64 w-full animate-pulse bg-neutral-100"></div>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.scrollbar-hide::-webkit-scrollbar {
  scrollbar-width: 1px;
  height: 4px;
  scrollbar-color: transparent;
}

.scrollbar-hide::-webkit-scrollbar-button {
  width: 0;
  height: 0;
}
.scrollbar-hide::-webkit-scrollbar-thumb {
  background: #ced4da;
  border-radius: 50px;
  scrollbar-width: 4px;
}
</style>
