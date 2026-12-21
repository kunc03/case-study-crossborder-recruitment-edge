<script setup lang="ts">
// Loading placeholder for JobCard, mirroring its real markup/spacing
// (image aspect ratio, padding, divider) so the page doesn't jump when the
// skeleton is swapped for real content, and so what's loading is
// recognizable as "a job card" rather than a generic gray block.
withDefaults(
  defineProps<{
    variant?: 'featured' | 'list';
  }>(),
  { variant: 'list' },
);
</script>

<template>
  <div
    class="relative flex h-full animate-pulse flex-col rounded-lg bg-white"
    :class="variant === 'list' ? 'p-3 sm:p-4' : 'overflow-hidden'"
  >
    <!-- Cover image -->
    <div class="aspect-[640/272] w-full shrink-0 bg-neutral-200" :class="variant === 'list' ? 'rounded-lg' : ''"></div>

    <!-- Content -->
    <div class="flex flex-1 flex-col" :class="variant === 'list' ? 'pt-4' : 'p-4 sm:p-5'">
      <!-- Tag pills + entries -->
      <div class="mb-3 flex items-center gap-2">
        <div class="h-6 w-16 rounded-full bg-neutral-200"></div>
        <div class="h-6 w-20 rounded-full bg-neutral-200"></div>
      </div>

      <!-- Eyebrow (job name) -->
      <div class="mb-2 h-3 w-24 rounded bg-neutral-100"></div>

      <!-- Title (2 lines) -->
      <div class="mb-3 flex flex-col gap-2">
        <div class="h-4 w-full rounded bg-neutral-200"></div>
      </div>

      <!-- Location + salary -->
      <div class="mb-4 flex items-center gap-4">
        <div class="h-3 w-20 rounded bg-neutral-100"></div>
        <div class="h-3 w-28 rounded bg-neutral-100"></div>
      </div>

      <!-- Company footer -->
      <div class="mt-auto flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <div class="h-6 w-6 shrink-0 rounded-full bg-neutral-200"></div>
          <div class="h-3 w-24 rounded bg-neutral-100"></div>
        </div>
        <div class="h-3 w-6 rounded bg-neutral-100"></div>
      </div>
    </div>

    <!-- Divider matching the real 'list' card's bottom rule, so row height
         and spacing stay identical once the skeleton is replaced. -->
    <hr
      v-if="variant === 'list'"
      class="pointer-events-none absolute inset-x-2 bottom-0 h-px border-0 bg-neutral-200"
    />
  </div>
</template>
