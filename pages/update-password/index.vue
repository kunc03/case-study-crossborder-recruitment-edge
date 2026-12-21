<script setup lang="ts">
definePageMeta({
  layout: 'auth',
});
</script>

<template>
  <div class="flex h-svh w-full items-center justify-center p-4 sm:p-8">
    <div
      class="flex w-full max-w-[1000px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl md:h-[600px] md:flex-row"
    >
      <PagesAuthFormUpdatePassword />
    </div>
    <div class="fixed right-5 bottom-5 hidden lg:block">
      <img src="/images/character-2.svg" class="h-32 w-auto" alt="character" />
    </div>
  </div>
</template>
