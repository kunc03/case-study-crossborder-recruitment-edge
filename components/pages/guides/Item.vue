<script lang="ts" setup>
const props = defineProps({
  data: {
    type: Object,
    default: null,
  },
});
</script>

<template>
  <div class="min-w-[230px]">
    <div v-if="props.data.image" class="mb-4 h-[158px] overflow-hidden bg-neutral-100 sm:h-[200px]">
      <NuxtLink :to="`/guides/${props.data.slug}`">
        <img :src="props.data.image" :alt="`gambar ${props.data.title}`" class="h-full w-full object-cover" />
      </NuxtLink>
    </div>

    <div class="mb-4">
      <NuxtLink :to="`/guides/${props.data.slug}`">
        <p class="mb-2 line-clamp-2 font-bold">{{ props.data.title }}</p>
      </NuxtLink>
      <p v-if="props.data.content" class="line-clamp-3 text-sm text-neutral-600">
        {{ props.data.content }}
      </p>
    </div>

    <NuxtLink
      :to="`/guides/${props.data?.slug}`"
      class="text-primary-500 inline-flex cursor-pointer items-center gap-2 py-1 font-semibold"
    >
      {{ $t('guides.read_more') }} <IconArrowRight />
    </NuxtLink>
  </div>
</template>
