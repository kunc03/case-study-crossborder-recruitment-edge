<script setup lang="ts">
const props = defineProps<{
  closeModal: () => void;
  imageIndex: number;
  imageUrl: string[] | undefined;
}>();

if (props.imageUrl === undefined || props.imageUrl.length === 0) {
  throw new Error('imageUrl prop is required and cannot be empty');
}

const defaultIndex = ref(props.imageIndex >= 0 && props.imageIndex < props.imageUrl.length ? props.imageIndex : 0);

const direction = ref<'next' | 'prev'>('next');

const nextSlide = () => {
  direction.value = 'next';
  if (defaultIndex.value < props.imageUrl!.length - 1) {
    defaultIndex.value = defaultIndex.value + 1;
  } else {
    defaultIndex.value = 0;
  }
};

const prevSlide = () => {
  direction.value = 'prev';
  if (defaultIndex.value > 0) {
    defaultIndex.value = defaultIndex.value - 1;
  } else {
    defaultIndex.value = props.imageUrl!.length - 1;
  }
};
</script>
<template>
  <section>
    <div class="absolute top-6 right-6 z-50 flex gap-2">
      <div class="rounded-2xl bg-white px-2 py-1">{{ defaultIndex + 1 }} / {{ props.imageUrl.length }}</div>
      <button
        class="bg-primary-500 hover:bg-primary-700 cursor-pointer rounded-full p-1 text-white duration-300"
        @click="props.closeModal()"
      >
        <IconClose class="h-6 w-6" />
      </button>
    </div>

    <div class="relative h-full w-full overflow-hidden rounded-t-2xl border-b border-gray-300">
      <div class="aspect-[3/2] rounded-2xl lg:w-[900px]">
        <Transition :name="direction === 'next' ? 'slide-left' : 'slide-right'" mode="out-in">
          <img
            :key="props.imageUrl[defaultIndex]"
            :src="props.imageUrl[defaultIndex]"
            :alt="`Gallery image ${defaultIndex + 1}`"
            class="h-full w-full overflow-hidden rounded-2xl object-contain object-center"
          />
        </Transition>
      </div>
    </div>

    <div class="flex justify-between p-3">
      <button class="cursor-pointer" @click="prevSlide">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6 text-gray-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button class="cursor-pointer" @click="nextSlide">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6 text-gray-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  </section>
</template>

<style scoped>
.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition:
    transform 0.15s ease,
    opacity 0.15s ease;
  position: absolute;
  inset: 0;
}

.slide-left-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.slide-left-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}

.slide-right-enter-from {
  transform: translateX(-100%);
  opacity: 0;
}

.slide-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

.slide-left-enter-to,
.slide-left-leave-from,
.slide-right-enter-to,
.slide-right-leave-from {
  transform: translateX(0);
  opacity: 1;
}
</style>
