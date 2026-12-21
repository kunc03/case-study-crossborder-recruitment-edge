<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import type { SimpleStep } from '~/types/landingPage';
import { getImageUrl } from '~/composables/useSupabase';

const props = defineProps<{
  data: SimpleStep;
}>();

const collapse = ref(false);

onMounted(() => {
  if (props.data?.order === 1) {
    collapse.value = true;
  }
});

const titleToSlug = (title: string | null) => {
  return title
    ?.toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
};
</script>

<template>
  <div>
    <div class="overflow-hidden rounded-2xl text-black">
      <div class="bg-primary-500 relative min-h-[275px] overflow-hidden">
        <template v-if="!props.data?.image">
          <div class="flex items-center gap-3 p-3">
            <span class="text-primary-300 text-[44px] font-extrabold">{{ props.data?.order }}</span>
            <span class="wysiwyg-content text-lg font-semibold" v-html="props.data?.title"></span>
          </div>
          <div class="px-4">
            <div class="wysiwyg-content text-justify text-sm leading-5 font-thin" v-html="props.data?.content"></div>
          </div>
        </template>
        <template v-else>
          <div class="relative">
            <div class="mb-2 flex items-center gap-3 p-3">
              <span class="text-primary-300 text-[44px] font-extrabold">{{ props.data?.order }}</span>
            </div>
            <img
              :src="getImageUrl(props.data?.image)"
              class="absolute inset-x-0 top-4 w-full object-cover md:-bottom-3/4 xl:bottom-0"
            />
          </div>
        </template>
      </div>

      <div class="bg-primary-700 p-3 text-white">
        <button class="flex w-full items-center justify-between gap-3" @click="collapse = !collapse">
          <span class="text-sm font-bold">{{ $t('home.steps.everything_you_need_to_know') }}</span>
          <div class="cursor-pointer p-1">
            <IconArrowDown :class="{ 'rotate-180': collapse }" class="transition-transform duration-500" />
          </div>
        </button>

        <Transition
          enter-active-class="transition-[max-height] duration-500 ease-in-out"
          leave-active-class="transition-[max-height] duration-500 ease-in-out"
          enter-from-class="max-h-0"
          enter-to-class="max-h-[1000px]"
          leave-from-class="max-h-[1000px]"
          leave-to-class="max-h-0"
        >
          <div v-if="collapse" class="mt-2 overflow-hidden text-sm">
            <ul class="list-decimal space-y-2 pl-5">
              <li v-for="(item, index) in props.data?.step_guides" :key="item.guides?.slug || index">
                <NuxtLink :href="`guides/${item.guides?.slug}`" class="hover:text-primary-300 text-white/90">
                  <span v-html="item.guides?.title"></span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>
