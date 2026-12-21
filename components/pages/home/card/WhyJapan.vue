<script lang="ts" setup>
import type { WhyJapanItem } from '~/types/landingPage';

const props = defineProps<{ data: WhyJapanItem }>();

const collapsed = ref(true);

const imageUrl = computed(() => {
  return props.data.whyjapan_images?.[0]?.image ? getImageUrl(props.data.whyjapan_images[0].image) : '/placeholder.jpg';
});
</script>

<template>
  <div class="bg-primary-100 group relative h-[380px] w-[288px] overflow-hidden rounded-xl md:w-auto">
    <div class="absolute inset-0 z-0">
      <ClientOnly>
        <img :src="imageUrl" class="h-full w-full object-cover" />
        <template #fallback>
          <div class="h-full w-full animate-pulse bg-neutral-200"></div>
        </template>
      </ClientOnly>
    </div>
    <div class="absolute inset-0 z-10 bg-[#00343366]"></div>
    <div class="absolute inset-x-0 bottom-0 z-20 bg-[#02050299] px-4 py-5 text-white md:min-h-[98px]">
      <div class="flex justify-between">
        <h4 class="wysiwyg-content !text-xl font-semibold !text-white [&_*]:!text-white" v-html="props.data.title"></h4>
        <div class="md:hidden">
          <PButton class="bg-secondary-200 !p-[7px]" rounded @click="collapsed = !collapsed">
            <IconArrowDown class="h-5 w-5 transform" :class="{ 'rotate-180': !collapsed }" />
          </PButton>
        </div>
      </div>
      <div
        class="wysiwyg-content max-h-0 -translate-y-4 transform overflow-hidden text-sm !text-white opacity-0 transition-all duration-500 ease-in-out md:group-hover:mt-4 md:group-hover:max-h-40 md:group-hover:translate-y-0 md:group-hover:opacity-100 [&_*]:!text-white"
        :class="{ 'mt-4 max-h-40 translate-y-0 opacity-100': !collapsed }"
        v-html="props.data.content"
      ></div>
    </div>
  </div>
</template>
