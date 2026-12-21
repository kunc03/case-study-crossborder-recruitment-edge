<script setup lang="ts">
/**
 * Loading placeholder for /portfolio. Mirrors the real card layout
 * (header + language note + PortfolioForm fields) so nothing jumps when the
 * data arrives. Uses PrimeVue's PSkeleton, same as the Profile pages.
 */
</script>

<template>
  <div class="space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8" aria-busy="true">
    <!-- Title / subtitle + status + edit -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="space-y-2">
        <PSkeleton width="10rem" height="1.5rem" />
        <PSkeleton width="16rem" height="1rem" />
      </div>
      <div class="flex items-center gap-3">
        <PSkeleton width="5.5rem" height="1.5rem" border-radius="9999px" />
        <PSkeleton width="4.5rem" height="2.25rem" border-radius="0.5rem" />
      </div>
    </div>

    <!-- Language note -->
    <PSkeleton width="100%" height="2.25rem" border-radius="0.5rem" />

    <!-- Photo -->
    <div class="space-y-2">
      <PSkeleton width="4rem" height="1rem" />
      <div class="flex items-center gap-4">
        <PSkeleton width="6rem" height="6rem" border-radius="1rem" />
        <div class="space-y-2">
          <PSkeleton width="8rem" height="2.25rem" border-radius="0.5rem" />
          <PSkeleton width="11rem" height="0.75rem" />
        </div>
      </div>
    </div>

    <!-- Catchphrase -->
    <div class="space-y-2">
      <PSkeleton width="7rem" height="1rem" />
      <PSkeleton width="100%" height="4rem" border-radius="0.5rem" />
    </div>

    <!-- Country / Age group / Japanese level -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div v-for="i in 3" :key="`row3-${i}`" class="space-y-2">
        <PSkeleton width="6rem" height="1rem" />
        <PSkeleton width="100%" height="2.5rem" border-radius="0.5rem" />
      </div>
    </div>

    <!-- Subheadline / Desired job field -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div v-for="i in 2" :key="`row2-${i}`" class="space-y-2">
        <PSkeleton width="8rem" height="1rem" />
        <PSkeleton width="100%" height="2.5rem" border-radius="0.5rem" />
      </div>
    </div>

    <!-- Experience / Strengths / Future goal / Self PR -->
    <div v-for="i in 4" :key="`text-${i}`" class="space-y-2">
      <PSkeleton width="9rem" height="1rem" />
      <PSkeleton width="100%" :height="i === 4 ? '5rem' : '4rem'" border-radius="0.5rem" />
    </div>

    <!-- Hobbies (card grid) -->
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <PSkeleton width="5rem" height="1rem" />
        <PSkeleton width="2rem" height="0.75rem" />
      </div>
      <div class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <div v-for="i in 2" :key="`hobby-${i}`" class="overflow-hidden rounded-xl border border-neutral-200">
          <PSkeleton width="100%" height="auto" border-radius="0" class="aspect-[4/3]" />
          <div class="space-y-3 p-3">
            <div class="space-y-1.5">
              <PSkeleton width="4rem" height="0.75rem" />
              <PSkeleton height="2.5rem" border-radius="0.5rem" />
            </div>
            <div class="space-y-1.5">
              <PSkeleton width="5rem" height="0.75rem" />
              <PSkeleton height="2.5rem" border-radius="0.5rem" />
            </div>
          </div>
        </div>
        <PSkeleton height="100%" border-radius="0.75rem" class="min-h-[16rem]" />
      </div>
    </div>
  </div>
</template>
