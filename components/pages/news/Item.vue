<script lang="ts" setup>
import { format } from 'date-fns';

const props = defineProps({
  data: {
    type: Object,
    default: null,
  },
});
</script>

<template>
  <div class="min-w-[230px]">
    <div class="mb-4 h-[158px] overflow-hidden bg-neutral-100 sm:h-[200px]">
      <NuxtLink :to="`/news/${props.data.slug}`">
        <img
          :src="getImageUrl(props.data.image)"
          :alt="`gambar ${props.data.title}`"
          class="h-full w-full object-cover"
        />
      </NuxtLink>
    </div>

    <span class="mb-3 flex items-center gap-1 text-sm font-semibold text-neutral-500">
      <IconClock /> {{ props.data?.publishedat ? format(new Date(props.data?.publishedat), 'dd MMM yyyy') : '-' }}</span
    >
    <div class="mb-3 flex flex-nowrap items-center gap-2 overflow-hidden">
      <NuxtLink
        v-if="props.data.country"
        :to="`/news?country=${props.data.country}`"
        class="flex max-w-[120px] shrink-0 items-center gap-1 truncate rounded-full bg-[#0081DC33] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#0081DC]"
      >
        {{ props.data.country }}
      </NuxtLink>
      <NuxtLink
        v-for="(cat, i) in props.data?.news_category_relations?.slice(0, props.data?.country ? 2 : 3)"
        :key="i"
        :to="`/news?category=${cat?.news_categories?.name}`"
        class="flex max-w-[120px] shrink-0 items-center gap-1 truncate rounded-full bg-[#96D70133] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#78AB02]"
      >
        {{ cat?.news_categories?.name }}
      </NuxtLink>
    </div>
    <div class="mb-3 text-sm font-medium text-neutral-500">By {{ props.data?.publishedby }}</div>
    <div class="mb-4">
      <NuxtLink :to="`/news/${props.data.slug}`">
        <p class="mb-2 line-clamp-2 font-bold">{{ props.data.title }}</p>
      </NuxtLink>
      <p class="line-clamp-3 text-sm text-neutral-600">
        {{ extractTextFromHtml(props.data?.content) }}
      </p>
    </div>
    <NuxtLink
      :to="`/news/${props.data?.slug}`"
      class="text-primary-500 inline-flex cursor-pointer items-center gap-2 py-1 font-semibold"
    >
      Read More <IconArrowRight />
    </NuxtLink>
  </div>
</template>
