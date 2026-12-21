import type { Ref } from 'vue';

/**
 * Keeps a skeleton on screen for at least `minMs` once shown, so a fetch that
 * resolves near-instantly (e.g. client-side route change with cached data)
 * doesn't make the skeleton flash for a single frame. Does not delay when the
 * skeleton *appears* — only how soon it may disappear.
 * Ported from kb-employer composables/useMinLoadingDuration.ts.
 */
export function useMinLoadingDuration(loading: Ref<boolean>, minMs = 400) {
  const show = ref(loading.value);
  let shownAt = loading.value ? Date.now() : 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(loading, (isLoading) => {
    clearTimeout(timer);

    if (isLoading) {
      show.value = true;
      shownAt = Date.now();
      return;
    }

    const remaining = Math.max(0, minMs - (Date.now() - shownAt));
    if (remaining === 0) {
      show.value = false;
    } else {
      timer = setTimeout(() => {
        show.value = false;
      }, remaining);
    }
  });

  onBeforeUnmount(() => clearTimeout(timer));

  return show;
}
