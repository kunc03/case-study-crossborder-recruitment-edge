<script setup lang="ts">
import { format } from 'date-fns';
import type { NewsItem } from '~/types/news';

const copied = ref<Record<string, boolean>>({});

const newsStore = useNewsStore();

const copyLink = async (slug: string) => {
  try {
    const article = newsStore.news.find((a: NewsItem) => a.slug === slug);
    if (!article) return;

    await navigator.clipboard.writeText(window.location.origin + '/news/' + article.slug);
    copied.value[slug] = true;

    setTimeout(() => {
      copied.value[slug] = false;
    }, 2000);
  } catch (err) {
    console.error('Failed to copy: ', err);
  }
};
</script>

<template>
  <div class="flex flex-col">
    <!-- Loading Skeleton -->
    <div v-if="newsStore.loading" class="divide-y divide-neutral-200">
      <div v-for="i in 5" :key="i" class="flex animate-pulse flex-col gap-4 py-6 md:flex-row md:items-start">
        <div class="w-full md:w-1/3">
          <div class="aspect-[321/226] w-full rounded-lg bg-neutral-200"></div>
        </div>
        <div class="flex flex-1 flex-col gap-3">
          <div class="flex items-center gap-3">
            <div class="h-4 w-24 rounded bg-neutral-200"></div>
            <div class="h-5 w-16 rounded-full bg-neutral-200"></div>
          </div>
          <div class="h-4 w-20 rounded bg-neutral-200"></div>
          <div class="h-6 w-3/4 rounded bg-neutral-200"></div>
          <div class="h-4 w-full rounded bg-neutral-200"></div>
          <div class="h-4 w-2/3 rounded bg-neutral-200"></div>
        </div>
      </div>
    </div>

    <!-- News List Content -->
    <div v-else-if="newsStore.news.length > 0" class="divide-y divide-neutral-200">
      <div
        v-for="(data, index) in newsStore.news"
        :key="index"
        class="flex flex-col gap-4 py-6 md:flex-row md:items-start"
      >
        <div class="w-full md:w-1/3">
          <NuxtLink v-if="data?.slug" :to="`/news/${data.slug}`" class="block aspect-[321/226]">
            <img
              :src="getImageUrl(data.image)"
              :alt="`gambar ${data.title}`"
              class="h-full w-full cursor-pointer rounded-lg object-cover transition hover:opacity-90"
            />
          </NuxtLink>
        </div>

        <div class="flex flex-1 flex-col gap-3">
          <div class="flex flex-wrap items-start gap-3">
            <div class="items-center gap-4 md:flex">
              <span class="flex items-center gap-1 text-sm text-neutral-500">
                <IconClock /> {{ data?.publishedat ? format(new Date(data?.publishedat), 'dd MMM yyyy') : '-' }}
              </span>
              <div class="mt-2.5 flex items-center gap-2 md:mt-0">
                <div class="flex items-center gap-2 overflow-hidden">
                  <NuxtLink
                    v-if="data?.country"
                    :to="`/news?country=${data?.country}`"
                    class="flex shrink-0 items-center gap-1 rounded-full bg-[#0081DC33] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#0081DC]"
                  >
                    {{ data?.country }}
                  </NuxtLink>
                  <NuxtLink
                    v-for="(cat, i) in data?.news_category_relations?.slice(0, data?.country ? 2 : 3)"
                    :key="i"
                    :to="`/news?category=${cat?.news_categories?.name}`"
                    class="shrink-0 items-center gap-1 rounded-full bg-[#96D70133] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#78AB02]"
                    :class="[cat?.news_categories?.name ? 'flex' : 'hidden']"
                  >
                    {{ cat?.news_categories?.name }}
                  </NuxtLink>
                </div>
              </div>
            </div>

            <button
              class="text-primary-500 ml-auto flex cursor-pointer items-center gap-1 text-sm font-semibold"
              @click="() => copyLink(data?.slug)"
            >
              {{ copied[data?.slug] ? 'Copied!' : 'Share' }}
              <IconShare />
            </button>
          </div>

          <div class="text-sm text-neutral-500">By {{ data.publishedby }}</div>
          <NuxtLink v-if="data?.slug" :to="`/news/${data.slug}`">
            <h4 class="line-clamp-2 text-lg font-bold">{{ data.title }}</h4>
          </NuxtLink>

          <p class="line-clamp-2 text-sm text-neutral-600">
            {{ extractTextFromHtml(data?.content) }}
          </p>

          <NuxtLink
            :to="`/news/${data?.slug}`"
            class="text-primary-500 hover:text-primary-400 mt-2 flex w-[110px] items-center gap-2 text-sm font-semibold"
          >
            Read More <IconArrowRight />
          </NuxtLink>
        </div>
      </div>
    </div>
    <div v-else class="flex flex-col items-center justify-center py-16 text-neutral-500">
      <p class="text-lg font-semibold">No news available</p>
      <p class="text-sm">Try selecting another category or country.</p>
    </div>
  </div>
</template>
