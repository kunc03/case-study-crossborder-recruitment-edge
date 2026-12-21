<script setup lang="ts">
const newsStore = useNewsStore();

const props = defineProps({
  typeNews: {
    type: String,
    default: '',
  },
});

const route = useRoute();

const category = computed(() => route.query.category as string | undefined);

const countries = [
  { label: 'Indonesia', icon: '/svg/indonesia-circle.svg' },
  { label: 'Vietnam', icon: '/svg/vietnam-circle.svg' },
  { label: 'China', icon: '/svg/china-circle.svg' },
  { label: 'Japan', icon: '/svg/japan-circle.svg' },
];
</script>

<template>
  <div class="flex gap-4 overflow-x-auto pb-2">
    <PButton
      label="All"
      class="p-button-44 flex-none px-6 font-semibold"
      :severity="!newsStore.country ? 'primary' : 'secondary'"
      rounded
      @click="newsStore.setCountry(props.typeNews, '', category)"
    />

    <div class="border-l border-neutral-300"></div>

    <PButton
      v-for="(c, i) in countries"
      :key="i"
      class="p-button-44 flex-none px-6 font-semibold"
      :severity="newsStore.country === c.label ? 'primary' : 'secondary'"
      rounded
      @click="newsStore.setCountry(props.typeNews, c.label, category)"
    >
      {{ c.label }}
      <img :src="c.icon" :alt="`bendera ${c.label.toLowerCase()}`" class="ml-2" />
    </PButton>
  </div>
</template>
