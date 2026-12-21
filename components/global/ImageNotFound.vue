<template>
  <svg
    class="h-full w-full"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 800 450"
    role="img"
    :aria-label="t('job_lists.image_not_found')"
  >
    <rect width="800" height="450" fill="#f1f5f9" />

    <g transform="translate(340, 150)">
      <rect width="120" height="90" rx="10" fill="none" stroke="#94a3b8" stroke-width="6" />
      <circle cx="20" cy="20" r="9" fill="#94a3b8" />

      <clipPath :id="frameId">
        <rect x="3" y="3" width="114" height="84" rx="8" />
      </clipPath>

      <g :clip-path="`url(#${frameId})`">
        <polygon points="14,88 48,40 76,88" fill="#94a3b8" />
        <polygon points="46,88 78,28 117,88" fill="#94a3b8" />
      </g>
    </g>

    <text x="400" y="308" text-anchor="middle" font-size="24" fill="#64748b">
      {{ t('job_lists.image_not_found') }}
    </text>
  </svg>
</template>

<script setup lang="ts">
// Generic "no image" placeholder — an inline SVG so it fills any image slot
// with no network request. Sized via `h-full w-full` on the root <svg> plus
// its `viewBox`, so it drops into whatever container is already there (see
// job-card.vue for an example fallback usage).
//
// No `font-family` is set on the <text> above — it's left to inherit the
// site-wide default from `html, body` in assets/css/base.css ('Plus Jakarta
// Sans', 'Noto Sans JP', sans-serif, reversed for `[lang="ja"]`), the same
// font every other page already renders with, instead of a hardcoded stack
// here that could drift out of sync with it.
//
// The clip-path id is randomized per instance (`useId()`) instead of a
// fixed "frame" string, since rendering more than one copy on the same page
// (e.g. several job cards missing a banner at once) would otherwise produce
// duplicate SVG ids and let one instance's clip-path silently reference
// another's.
const { t } = useI18n();
const frameId = `image-not-found-frame-${useId()}`;
</script>
