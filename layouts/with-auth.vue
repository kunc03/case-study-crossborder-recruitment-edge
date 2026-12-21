<script setup lang="ts"></script>

<template>
  <div>
    <GlobalHeader />
    <div class="mx-auto w-full max-w-[1241px]">
      <slot></slot>
    </div>
    <GlobalContactLauncher />
  </div>
</template>

<style scoped></style>
