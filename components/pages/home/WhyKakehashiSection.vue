<script setup lang="ts">
import { computed } from 'vue';
import { useLandingPageStore } from '~/stores/landingPage';
import { getImageUrl } from '~/composables/useSupabase';
import { renderRichContent } from '~/utils/contentParser';

const landingPageStore = useLandingPageStore();
const { landingWhyKakehashi } = storeToRefs(landingPageStore);

const reasons = computed(() => landingWhyKakehashi.value ?? []);

/**
 * Fallback SVG icons corresponding exactly to the 6 reasons from the HTML specification:
 * 1. Consultation / Discussion
 * 2. Career Guidance / Checklist
 * 3. Matching / Search People
 * 4. Visa Support / Passport Identification
 * 5. Travel to Japan / Flight Departure
 * 6. Life Support / Welcoming & Adaptation
 */
const defaultSvgIcons = [
  // 1. One-on-One Consultation
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-3l-3 2.5V10h-1a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><circle cx="8" cy="12.5" r="3.2"/><path d="M2 21.5v-1.8a6 6 0 0 1 12 0v1.8"/></svg>',
  // 2. Career Guidance
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 9h2"/><path d="M8 13h8"/><path d="M8 17h8"/></svg>',
  // 3. Company Matching
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m21 21-5.2-5.2"/><circle cx="10.5" cy="9" r="2"/><path d="M6.8 14.2a4 4 0 0 1 7.4 0"/></svg>',
  // 4. Visa Support
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 17h6"/></svg>',
  // 5. Travel to Japan
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
  // 6. Life in Japan Support
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/></svg>',
];
</script>

<template>
  <section v-if="reasons.length > 0" class="kb-why" aria-labelledby="kb-why-title">
    <div class="kb-wrap">
      <!-- Header -->
      <header class="kb-head">
        <h2 id="kb-why-title" class="kb-title">
          {{ $t('home.why_kakehashi.title') }} <span class="kb-six">{{ reasons.length }}</span>
          {{ $t('home.why_kakehashi.reasons_suffix', 'Reasons') }}
        </h2>
        <p class="kb-sub">
          {{ $t('home.why_kakehashi.subtitle', 'We provide comprehensive support so you can work and thrive in Japan.') }}
        </p>
      </header>

      <!-- 6 Reasons List with Flow Arrows -->
      <ol class="kb-list">
        <li v-for="(item, index) in reasons" :key="item.id" class="kb-item">
          <article class="kb-card">
            <!-- Icon with Number Badge -->
            <div class="kb-ico">
              <img v-if="item.icon" :src="getImageUrl(item.icon)" :alt="item.title" class="h-8 w-8 object-contain" />
              <!-- eslint-disable-next-line vue/no-v-html -->
              <span
                v-else
                class="flex h-full w-full items-center justify-center text-[#0B2557]"
                v-html="defaultSvgIcons[index % defaultSvgIcons.length]"
              ></span>
              <span class="kb-num">{{ index + 1 }}</span>
            </div>

            <!-- Title -->
            <h3>{{ item.title }}</h3>

            <!-- Description with newline & rich-text support -->
            <!-- eslint-disable-next-line vue/no-v-html -->
            <p v-html="renderRichContent(item.description || '')"></p>
          </article>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
/* ===== Section: Why Choose Kakehashi (Berdasarkan spesifikasi desain HTML persis) ===== */
.kb-why {
  --kb-ink: #0b2557;
  --kb-text: #3f5670;
  --kb-accent: #0a8db4;
  --kb-accent-dark: #0a6f96;
  --kb-tint: #dff1f9;
  --kb-gap: 24px;

  font-family:
    'Plus Jakarta Sans',
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  color: var(--kb-text);
  background:
    radial-gradient(40% 50% at 0% 0%, rgba(10, 141, 180, 0.1), transparent 70%),
    radial-gradient(40% 50% at 100% 100%, rgba(10, 141, 180, 0.1), transparent 70%),
    linear-gradient(180deg, #eaf6fb 0%, #f4fafd 100%);
  padding: clamp(56px, 8vw, 104px) 24px;
}

.kb-why *,
.kb-why *::before,
.kb-why *::after {
  box-sizing: border-box;
}

.kb-wrap {
  max-width: 1200px;
  margin: 0 auto;
}

/* Header */
.kb-head {
  text-align: center;
  max-width: 720px;
  margin: 0 auto clamp(40px, 6vw, 64px);
}

.kb-title {
  margin: 0;
  font-size: clamp(30px, 4.2vw, 44px);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--kb-ink);
  text-wrap: balance;
}

.kb-six {
  display: inline-block;
  margin: 0 0.12em;
  font-size: 1.25em;
  line-height: 1;
  color: var(--kb-accent);
}

.kb-sub {
  margin: 14px 0 0;
  font-size: clamp(15px, 1.6vw, 17px);
  line-height: 1.6;
  color: var(--kb-text);
}

/* Daftar alasan */
.kb-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--kb-gap);
}

.kb-item {
  position: relative;
  display: flex;
  animation: kb-rise 0.6s ease both;
}

.kb-item:nth-child(2) {
  animation-delay: 0.06s;
}
.kb-item:nth-child(3) {
  animation-delay: 0.12s;
}
.kb-item:nth-child(4) {
  animation-delay: 0.18s;
}
.kb-item:nth-child(5) {
  animation-delay: 0.24s;
}
.kb-item:nth-child(6) {
  animation-delay: 0.3s;
}

@keyframes kb-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* Kartu */
.kb-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 28px 28px 30px;
  background: #fff;
  border: 1px solid rgba(11, 37, 87, 0.08);
  border-radius: 24px;
  box-shadow:
    0 1px 2px rgba(11, 37, 87, 0.04),
    0 18px 36px -22px rgba(11, 37, 87, 0.25);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;
}

.kb-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 1px 2px rgba(11, 37, 87, 0.04),
    0 26px 44px -22px rgba(11, 37, 87, 0.35);
}

.kb-ico {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--kb-tint);
  color: var(--kb-ink);
}

.kb-ico :deep(svg) {
  width: 34px;
  height: 34px;
}

.kb-num {
  position: absolute;
  top: -4px;
  right: -8px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--kb-accent-dark);
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 0 0 3px #fff;
}

.kb-card h3 {
  margin: 22px 0 8px;
  font-size: 19px;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--kb-ink);
}

.kb-card p {
  margin: 0;
  font-size: 15px;
  line-height: 1.65;
  color: var(--kb-text);
}

/* Tablet: 2 kolom */
@media (max-width: 959px) {
  .kb-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Ponsel: 1 kolom, ikon di samping teks */
@media (max-width: 599px) {
  .kb-why {
    padding-left: 16px;
    padding-right: 16px;
  }
  .kb-list {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .kb-card {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    column-gap: 18px;
    align-items: start;
    padding: 22px 20px;
  }
  .kb-ico {
    grid-row: 1 / span 2;
  }
  .kb-card h3 {
    margin: 4px 0 6px;
    font-size: 17px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kb-item {
    animation: none;
  }
  .kb-card {
    transition: none;
  }
}
</style>
