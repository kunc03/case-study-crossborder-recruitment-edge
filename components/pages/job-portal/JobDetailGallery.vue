<script setup lang="ts">
const props = defineProps<{
  images: string[];
}>();

const modalImage = ref(false);
const modalIndex = ref(0);

const openModal = (index: number) => {
  modalIndex.value = index;
  modalImage.value = true;
};
</script>

<template>
  <section id="image-gallery" class="space-y-6">
    <div>
      <h2 class="text-primary-500 text-2xl font-semibold">Image Gallery</h2>
    </div>

    <div class="grid grid-cols-2 gap-4 lg:grid-cols-3">
      <div
        v-for="(image, index) in images"
        :key="index"
        class="h-[140px] cursor-pointer overflow-hidden rounded-2xl md:h-[180px] lg:h-[220px]"
        @click="openModal(index)"
      >
        <img :src="image" :alt="`Gallery image ${index + 1}`" class="h-full w-full object-contain" />
      </div>
    </div>

    <PDialog v-model:visible="modalImage" modal pt:mask:class="px-10">
      <template #container="{ closeCallback }">
        <PagesJobPortalJobImageZoom :close-modal="closeCallback" :image-index="modalIndex" :image-url="images" />
      </template>
    </PDialog>

    <div v-if="images.length > 6" class="flex justify-center">
      <PButton
        variant="outlined"
        label="Show More"
        class="border-primary-500 text-primary-500 hover:border-primary-600 hover:text-primary-600 px-8 py-2"
      />
    </div>
  </section>
</template>
