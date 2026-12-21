<script setup lang="ts"></script>

<template>
  <div class="w-full">
    <div class="min-h-svh bg-neutral-50">
      <slot></slot>
    </div>
    <GlobalContactLauncher />
    <PToast />
  </div>
</template>

<style scoped></style>
