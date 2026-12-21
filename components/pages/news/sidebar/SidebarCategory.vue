<template>
  <aside class="overflow-hidden rounded-2xl border border-[#CBCDD0] bg-white px-5">
    <header class="py-4">
      <h3 class="text-lg font-semibold">News by category</h3>
    </header>

    <ul class="mb-4 divide-y divide-gray-100">
      <li v-for="c in newsCategories" :key="c.id" class="flex items-center justify-between p-3">
        <NuxtLink
          :to="`/news?category=${c.name}`"
          class="flex w-full items-center justify-between gap-2 font-medium text-[#212529] hover:underline"
        >
          <div class="flex items-center gap-2">
            <IconNote class="h-6 w-6" />
            {{ c.name }}
          </div>
          <IconLinearArrowRight class="h-5 w-5 text-gray-400" />
        </NuxtLink>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
const newsStore = useNewsStore();
const { newsCategories } = storeToRefs(newsStore);

newsStore.fetchNewsCategories({ limit: 5, page: 1 });
</script>
