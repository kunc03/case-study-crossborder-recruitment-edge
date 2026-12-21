<script setup lang="ts">
definePageMeta({
  layout: 'without-footer',
});
</script>

<template>
  <div class="mx-auto flex h-[calc(100svh-70px)] w-full max-w-[1241px] flex-col sm:h-[calc(100svh-81px)]">
    <PagesAuthFormCompleteProfile class="flex-1" />
    <div class="pr-5 pb-1">
      <img src="/images/character-2.svg" class="ml-auto" alt="character" />
    </div>
  </div>
</template>

<style scoped></style>
