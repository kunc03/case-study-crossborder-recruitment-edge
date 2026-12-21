<template>
  <aside class="overflow-hidden rounded-2xl border border-[#CBCDD0] bg-white px-5">
    <header class="py-4">
      <h3 class="text-lg font-semibold">News by Country</h3>
    </header>

    <ul class="mb-4 divide-y divide-gray-100">
      <li v-for="c in countries" :key="c.code" class="flex items-center justify-between p-3">
        <NuxtLink :to="`/news?country=${c.label}`" class="flex w-full gap-2 font-medium text-[#212529] hover:underline">
          <img :src="`/svg/${c?.image}.svg`" :alt="c.label" class="h-6 w-6 rounded" />
          <span>{{ c.label }}</span>
          <IconLinearArrowRight class="ml-auto h-5 w-5 cursor-pointer text-gray-400" />
        </NuxtLink>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
const countries = [
  { code: 'ID', label: 'Indonesia', image: 'indonesia-circle', href: '/' },
  { code: 'CN', label: 'China', image: 'china-circle', href: '/' },
  { code: 'VN', label: 'Vietnam', image: 'vietnam-circle', href: '/' },
  { code: 'JA', label: 'Japan', image: 'japan-circle', href: '/' },
];
</script>
