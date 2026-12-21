<script setup lang="ts">
import { computed } from 'vue';
import { WhyKakehashiService } from '~/services/whyKakehashi';
import { getImageUrl } from '~/composables/useSupabase';
import { usePageBanner } from '~/composables/usePageBanner';
import { renderRichContent } from '~/utils/contentParser';
import type { WhyKakehashi } from '~/types/why-kakehashi';

const whyKakehashiService = new WhyKakehashiService();
const { imageUrl: bannerImage, overlayOpacity: bannerOverlay, onImageError: onBannerError } = usePageBanner('why-kakehashi');

// Fetch server-side list data aktif
const { data: items, status } = await useAsyncData<WhyKakehashi[]>('why-kakehashi-page-list', async () => {
  const { data, error } = await whyKakehashiService.getActiveList();
  if (error) {
    console.error('Error fetching Why Kakehashi list:', error);
    return [];
  }
  return data ?? [];
});

const whyList = computed(() => items.value ?? []);
</script>

<template>
  <main class="wu">
    <!-- Hero Header Banner -->
    <header class="wu-hero" :class="{ 'wu-hero--image': bannerImage }">
      <template v-if="bannerImage">
        <img :src="bannerImage" class="wu-hero-bg" alt="" aria-hidden="true" @error="onBannerError" />
        <div class="wu-hero-overlay" :style="{ opacity: bannerOverlay }"></div>
      </template>
      <div class="wu-hero-inner">
        <h1>{{ $t('why_kakehashi.title') }}</h1>
        <p>
          {{ $t('why_kakehashi.subtitle') }}
        </p>

        <!-- Quick Jump Filter Chips -->
        <ul v-if="whyList.length > 0" class="wu-chips" aria-label="Lompat ke alasan">
          <li v-for="(item, index) in whyList" :key="item.id || index">
            <a :href="`#wu-${index + 1}`">
              <b>{{ index + 1 }}</b>
              <span>{{ item.title }}</span>
            </a>
          </li>
        </ul>
      </div>
    </header>

    <!-- Main Content Container -->
    <div class="wu-steps">
      <!-- Loading State -->
      <div v-if="status === 'pending'" class="grid grid-cols-1 gap-6">
        <div v-for="n in 3" :key="n" class="h-64 animate-pulse rounded-3xl bg-neutral-100"></div>
      </div>

      <!-- Empty State -->
      <div v-else-if="whyList.length === 0" class="py-16 text-center">
        <p class="text-neutral-500">{{ $t('why_kakehashi.empty') }}</p>
      </div>

      <!-- Steps Alternating Zig-Zag List -->
      <section
        v-for="(item, index) in whyList"
        v-else
        :id="`wu-${index + 1}`"
        :key="item.id || index"
        class="wu-step"
        :aria-labelledby="`wu-${index + 1}-t`"
      >
        <!-- Media Photo Column -->
        <figure class="wu-media">
          <div class="wu-badge" aria-hidden="true">
            <span>{{ index + 1 }}</span>
          </div>
          <div class="wu-photo">
            <img v-if="item.image" :src="getImageUrl(item.image)" :alt="item.title" loading="lazy" />
            <div v-else class="flex h-full w-full items-center justify-center bg-[#D3F4F7] text-[#077C87]">
              <span class="text-xl font-bold">{{ item.title }}</span>
            </div>
          </div>
        </figure>

        <!-- Copy / Text Column -->
        <div class="wu-copy">
          <span class="wu-ghost" aria-hidden="true">
            {{ String(index + 1).padStart(2, '0') }}
          </span>
          <p class="wu-eyebrow">
            {{
              $t('why_kakehashi.step_badge', { current: index + 1, total: whyList.length }) ||
              `Langkah ${index + 1} dari ${whyList.length}`
            }}
          </p>
          <h2 :id="`wu-${index + 1}-t`">{{ item.title }}</h2>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div
            v-if="item.list_description"
            class="wysiwyg-content wu-desc"
            v-html="renderRichContent(item.list_description)"
          ></div>
          <NuxtLink :to="`/why-kakehashi/${item.id}`" class="wu-link">
            {{ $t('why_kakehashi.learn_more') }}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </NuxtLink>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
/* ===== Halaman "Why Kakehashi" (.wu-) ===== */
.wu {
  --wu-teal: #00bfcb;
  --wu-teal-dark: #077c87;
  --wu-teal-tint: #d3f4f7;
  --wu-ink: #0c2b36;
  --wu-text: #4b6169;
  --wu-navy: #0a3c5c;

  font-family:
    'Plus Jakarta Sans',
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  color: var(--wu-text);
  background: #fff;
  overflow-x: clip;
}

.wu *,
.wu *::before,
.wu *::after {
  box-sizing: border-box;
}

/* ---------- Hero ---------- */
.wu-hero {
  position: relative;
  overflow: hidden;
  color: #fff;
  text-align: center;
  padding: clamp(56px, 8vw, 96px) 24px clamp(64px, 9vw, 104px);
  background: linear-gradient(135deg, #0a3c5c 0%, #0b5478 55%, #0a7d96 100%);
}

.wu-hero::before,
.wu-hero::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.wu-hero::before {
  width: 420px;
  height: 420px;
  right: -120px;
  top: -180px;
  background: radial-gradient(circle, rgba(0, 191, 203, 0.35), transparent 68%);
}

.wu-hero::after {
  width: 360px;
  height: 360px;
  left: -140px;
  bottom: -200px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.14), transparent 68%);
}

/* Custom banner dari admin (hanya aktif jika ada gambar) */
.wu-hero-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
}

.wu-hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #0a3c5c 0%, #0b5478 55%, #0a7d96 100%);
  pointer-events: none;
}

.wu-hero--image::before,
.wu-hero--image::after {
  z-index: 1;
}

.wu-hero--image .wu-hero-inner {
  z-index: 2;
}

.wu-hero-inner {
  position: relative;
  z-index: 1;
  max-width: 760px;
  margin: 0 auto;
}

.wu-hero h1 {
  margin: 0;
  font-size: clamp(32px, 5vw, 52px);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.wu-hero p {
  margin: 16px auto 0;
  max-width: 620px;
  font-size: clamp(15px, 1.7vw, 18px);
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.86);
}

.wu-chips {
  list-style: none;
  margin: 32px 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.wu-chips a {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px 8px 8px;
  border-radius: 999px;
  color: #fff;
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(6px);
  transition:
    background 0.2s ease,
    transform 0.2s ease;
}

.wu-chips a b {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  color: var(--wu-navy);
  font-size: 12px;
  font-weight: 800;
}

.wu-chips a:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateY(-2px);
}

.wu-chips a:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}

/* ---------- Daftar langkah ---------- */
.wu-steps {
  position: relative;
  max-width: 1160px;
  margin: 0 auto;
  padding: clamp(56px, 8vw, 104px) 24px clamp(64px, 9vw, 112px);
  display: grid;
  gap: clamp(72px, 10vw, 128px);
}

.wu-step {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(40px, 7vw, 96px);
  scroll-margin-top: 32px;
}

.wu-step:nth-child(even) {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
}

.wu-step:nth-child(even) .wu-media {
  order: 2;
}

/* Foto */
.wu-media {
  position: relative;
  margin: 0;
  padding: 0 0 22px 22px;
}

.wu-step:nth-child(even) .wu-media {
  padding: 0 22px 22px 0;
}

.wu-media::before {
  content: '';
  position: absolute;
  inset: 22px 0 0 0;
  z-index: 0;
  border-radius: 32px;
  background: linear-gradient(135deg, var(--wu-teal-tint), rgba(0, 191, 203, 0.28));
  transform: rotate(-2.5deg);
}

.wu-step:nth-child(even) .wu-media::before {
  transform: rotate(2.5deg);
}

.wu-media::after {
  content: '';
  position: absolute;
  z-index: 0;
  width: 110px;
  height: 110px;
  right: -26px;
  bottom: -4px;
  background-image: radial-gradient(var(--wu-teal) 1.6px, transparent 1.8px);
  background-size: 14px 14px;
  opacity: 0.55;
}

.wu-step:nth-child(even) .wu-media::after {
  right: auto;
  left: -26px;
}

.wu-photo {
  position: relative;
  z-index: 1;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 28px;
  overflow: hidden;
  background: var(--wu-teal-tint);
  box-shadow: 0 30px 56px -28px rgba(7, 60, 70, 0.55);
  transform: rotate(1.2deg);
  transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.wu-step:nth-child(even) .wu-photo {
  transform: rotate(-1.2deg);
}

.wu-step:hover .wu-photo {
  transform: rotate(0) scale(1.012);
}

.wu-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Nomor bertanda lingkaran putus-putus */
.wu-badge {
  position: absolute;
  z-index: 2;
  top: -18px;
  left: 0;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  box-shadow: 0 14px 28px -12px rgba(7, 60, 70, 0.45);
}

.wu-badge::before {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 50%;
  border: 2px dashed var(--wu-teal);
}

.wu-badge span {
  position: relative;
  font-size: 24px;
  font-weight: 800;
  color: var(--wu-teal-dark);
}

.wu-step:nth-child(even) .wu-badge {
  left: auto;
  right: 0;
}

/* Teks */
.wu-copy {
  position: relative;
}

.wu-ghost {
  position: absolute;
  z-index: 0;
  top: -0.62em;
  right: 0;
  font-size: clamp(110px, 13vw, 170px);
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: transparent;
  -webkit-text-stroke: 2px rgba(0, 191, 203, 0.26);
  pointer-events: none;
  user-select: none;
}

.wu-copy > *:not(.wu-ghost) {
  position: relative;
  z-index: 1;
}

.wu-eyebrow {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--wu-teal-dark);
}

.wu-copy h2 {
  margin: 0 0 14px;
  font-size: clamp(27px, 3.2vw, 38px);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--wu-ink);
  text-wrap: balance;
}

.wu-desc {
  margin: 0 0 28px;
  max-width: 30em;
  font-size: clamp(16px, 1.5vw, 18.5px);
  line-height: 1.7;
}

.wu-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 22px;
  border-radius: 999px;
  border: 1.5px solid var(--wu-teal-dark);
  color: var(--wu-teal-dark);
  background: transparent;
  font-family: inherit;
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1;
  text-decoration: none;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.wu-link svg {
  width: 18px;
  height: 18px;
  transition: transform 0.2s ease;
}

.wu-link:hover {
  background: var(--wu-teal-dark);
  color: #fff;
  transform: translateY(-2px);
}

.wu-link:hover svg {
  transform: translateX(4px);
}

.wu-link:focus-visible {
  outline: 3px solid var(--wu-teal);
  outline-offset: 3px;
}

/* Tablet & ponsel: satu kolom, foto di atas */
@media (max-width: 859px) {
  .wu-step,
  .wu-step:nth-child(even) {
    grid-template-columns: 1fr;
    gap: 36px;
  }
  .wu-step:nth-child(even) .wu-media {
    order: 0;
  }
  .wu-media,
  .wu-step:nth-child(even) .wu-media {
    padding: 0 0 18px 18px;
  }
  .wu-step:nth-child(even) .wu-media {
    padding: 0 18px 18px 0;
  }
  .wu-photo,
  .wu-step:nth-child(even) .wu-photo {
    transform: none;
  }
  .wu-ghost {
    display: none;
  }
  .wu-copy {
    padding: 0 4px;
  }
}

@media (max-width: 479px) {
  .wu-steps {
    padding-left: 16px;
    padding-right: 16px;
  }
  .wu-badge {
    width: 58px;
    height: 58px;
  }
  .wu-badge span {
    font-size: 20px;
  }
  .wu-link {
    width: 100%;
    justify-content: center;
  }
  .wu-chips {
    flex-wrap: nowrap;
    overflow-x: auto;
    justify-content: flex-start;
    margin-left: -24px;
    margin-right: -24px;
    padding: 4px 24px;
    scrollbar-width: none;
  }
  .wu-chips a {
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wu-photo,
  .wu-link,
  .wu-link svg,
  .wu-chips a {
    transition: none;
  }
}
</style>
