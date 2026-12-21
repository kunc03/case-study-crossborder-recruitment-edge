<script setup lang="ts">
/**
 * Validation tooltip that replaces the browser's native "Please fill out this field" bubble.
 * Place inside a `relative` wrapper next to the field it describes.
 *
 * Usage:
 *   <div class="relative">
 *     <input aria-describedby="email-error" ... />
 *     <GlobalFieldTooltip id="email-error" :show="!!error" :message="error" />
 *   </div>
 */
const props = withDefaults(
  defineProps<{
    show: boolean;
    message?: string;
    id?: string;
    placement?: 'top' | 'bottom';
    variant?: 'error' | 'warning' | 'info';
  }>(),
  { message: '', id: undefined, placement: 'bottom', variant: 'error' },
);

const tone = computed(
  () =>
    ({
      error: { icon: 'bg-red-500' },
      warning: { icon: 'bg-amber-500' },
      info: { icon: 'bg-[#0098a1]' },
    })[props.variant],
);
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 scale-95"
    leave-active-class="transition duration-150 ease-in"
    leave-to-class="opacity-0 scale-95"
  >
    <div
      v-if="show && message"
      :id="id"
      role="alert"
      aria-live="assertive"
      class="pointer-events-none absolute left-3 z-30 w-max max-w-[min(320px,calc(100%-1.5rem))]"
      :class="placement === 'bottom' ? 'top-full mt-3 origin-top-left' : 'bottom-full mb-3 origin-bottom-left'"
    >
      <!-- Arrow -->
      <span
        aria-hidden="true"
        class="absolute left-5 h-3 w-3 rotate-45 rounded-[2px] bg-white"
        :class="placement === 'bottom' ? '-top-1.5' : '-bottom-1.5'"
      ></span>

      <div
        class="relative flex items-center gap-2.5 rounded-xl bg-white py-2.5 pr-3.5 pl-3 text-[13px] leading-snug font-semibold text-gray-800 shadow-[0_12px_32px_-10px_rgba(12,43,54,0.45)] ring-1 ring-black/5"
      >
        <span
          aria-hidden="true"
          class="grid h-5 w-5 shrink-0 place-items-center rounded-full text-white"
          :class="tone.icon"
        >
          <svg
            viewBox="0 0 24 24"
            class="h-3 w-3"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
          >
            <path d="M12 6v7" />
            <path d="M12 18h.01" />
          </svg>
        </span>
        <span>{{ message }}</span>
      </div>
    </div>
  </Transition>
</template>
