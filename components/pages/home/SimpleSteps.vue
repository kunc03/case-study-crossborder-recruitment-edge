<script lang="ts" setup>
const landingPageStore = useLandingPageStore();
const { landingPage, simpleSteps } = storeToRefs(landingPageStore);
const authStore = useAuthStore();

const ctaPhotos = {
  sel: '/images/cta-sel.svg',
  han: '/images/cta-han.svg',
  rai: '/images/cta-rai.svg',
};

const handleApplyNow = () => {
  authStore.handleApplyNow();
};

onMounted(async () => {});
</script>

<template>
  <div class="relative w-full">
    <ClientOnly>
      <div class="relative z-10 mx-auto w-full max-w-[1241px] px-4 pt-14 md:pt-20 lg:mt-12">
        <section class="cl">
          <div class="cl-v1">
            <div class="cl-mosaic" aria-hidden="true">
              <div class="cl-ban">
                <div class="cl-ban-copy">
                  <img class="cl-logo" src="/images/kb-logo.svg" alt="" width="92" height="92" loading="lazy" />
                  <p :lang="$i18n.locale">{{ $t('home.steps.cta_tagline') }}</p>
                </div>
                <div class="cl-hearts">
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.5 5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3 3.5 0 5.3 3.6 4 6.8C19.5 16.4 12 21 12 21z"
                      fill="#D9D3C5"
                      stroke="#151515"
                      stroke-width="2.4"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.5 5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3 3.5 0 5.3 3.6 4 6.8C19.5 16.4 12 21 12 21z"
                      fill="#D9D3C5"
                      stroke="#151515"
                      stroke-width="2.4"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
              <div class="cl-t cl-t--sel" :style="{ backgroundImage: `url(${ctaPhotos.sel})` }"></div>
              <div class="cl-t cl-t--han" :style="{ backgroundImage: `url(${ctaPhotos.han})` }"></div>
              <div class="cl-t cl-t--rai" :style="{ backgroundImage: `url(${ctaPhotos.rai})` }"></div>
            </div>

            <div class="cl-card">
              <div class="cl-copy" v-html="landingPage?.tagline_title"></div>
              <button class="cl-btn cl-btn--solid" type="button" @click="handleApplyNow">
                {{ $t('home.steps.apply_now') }}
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
              </button>
            </div>
          </div>
        </section>
      </div>
      <template #fallback>
        <div class="mx-auto w-full max-w-[1241px] px-4 pt-14 opacity-0 md:pt-20 lg:mt-12">
          <!-- Empty space to maintain layout -->
          <div class="h-[500px] md:h-[450px]"></div>
        </div>
      </template>
    </ClientOnly>

    <div class="relative -mt-[400px] w-full md:-mt-[225px]">
      <!-- Top wave -->
      <div class="relative h-[40px] w-full overflow-hidden leading-[0] md:h-[80px]">
        <svg
          class="wave-svg absolute bottom-0 h-full w-[200%]"
          viewBox="0 0 2880 400"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
        </svg>
      </div>
      <!-- Content -->
      <div class="lj-steps bg-[#FEFAE9] pt-[400px] md:pt-[225px]">
        <div class="lj-wrap mx-auto w-full max-w-[1241px] px-4 pb-14 md:pb-[80px]">
          <header class="lj-head">
            <div>
              <h2 id="lj-steps-title" class="lj-title" v-html="landingPage?.about_title || $t('home.steps.title')"></h2>
              <div
                v-if="landingPage?.about_subtitle"
                class="wysiwyg-content mt-2 max-w-2xl text-sm font-medium text-[#425A5F] md:text-base"
                v-html="landingPage?.about_subtitle"
              ></div>
            </div>
            <div>
              <button class="lj-btn" type="button" @click="handleApplyNow">
                {{ $t('home.steps.apply_now') }}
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
              </button>
            </div>
          </header>

          <ol class="lj-list">
            <li v-for="(item, index) in simpleSteps" :key="item.id || index" class="lj-step">
              <div class="lj-node">
                <span class="lj-num">{{ item.order || index + 1 }}</span>
              </div>

              <!-- Photo Card (Step 4 / item with image) -->
              <article v-if="item.image || index === 3" class="lj-card lj-card--photo">
                <h3 v-html="item.title || $t('home.steps.title')"></h3>
                <span class="lj-sky" aria-hidden="true"></span>
                <img
                  v-if="item.image"
                  :src="getImageUrl(item.image)"
                  :alt="item.title || 'Simple Step Image'"
                  class="lj-photo-img"
                />
              </article>

              <!-- Standard Content Card (Steps 1-3) -->
              <article v-else class="lj-card">
                <div class="lj-ico">
                  <!-- Step 1 Icon -->
                  <svg
                    v-if="index % 3 === 0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
                    <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
                  </svg>
                  <!-- Step 2 Icon -->
                  <svg
                    v-else-if="index % 3 === 1"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="6" />
                    <path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5" />
                  </svg>
                  <!-- Step 3 Icon -->
                  <svg
                    v-else
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6" />
                    <path d="m9 15 2 2 4-4" />
                  </svg>
                </div>

                <h3 v-html="item.title"></h3>
                <div class="wysiwyg-content lj-desc" v-html="item.content"></div>

                <div v-if="item.step_guides && item.step_guides.length > 0" class="lj-points">
                  <span class="lj-points-label">{{ $t('home.steps.everything_you_need_to_know') }}</span>
                  <ul>
                    <li v-for="(guideItem, gIndex) in item.step_guides" :key="guideItem.guides?.slug || gIndex">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="3"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                      <NuxtLink
                        v-if="guideItem.guides?.slug"
                        :to="`/guides/${guideItem.guides?.slug}`"
                        class="hover:underline"
                      >
                        <span v-html="guideItem.guides?.title"></span>
                      </NuxtLink>
                      <span v-else v-html="guideItem.guides?.title"></span>
                    </li>
                  </ul>
                </div>
              </article>
            </li>
          </ol>
        </div>
      </div>

      <!-- Bottom wave -->
      <div class="relative h-[40px] w-full rotate-180 overflow-hidden leading-[0] md:h-[80px]">
        <svg
          class="wave-svg absolute bottom-0 h-full w-[200%]"
          viewBox="0 0 2880 400"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wave-svg {
  animation: wave-move 10s linear infinite;
}

@keyframes wave-move {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}

/* ===== Section: Langkah Sederhana (.lj-) ===== */
.lj-steps {
  --lj-cream: #fcf7e5;
  --lj-teal: #00bfcb;
  --lj-teal-dark: #06707a;
  --lj-ink: #07313a;
  --lj-text: #425a5f;
  --lj-line: rgba(6, 112, 122, 0.35);
  --lj-gap: 24px;

  font-family:
    'Plus Jakarta Sans',
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  color: var(--lj-text);
  background: radial-gradient(55% 60% at 100% 0%, rgba(0, 191, 203, 0.12), transparent 70%), var(--lj-cream);
}

.lj-steps *,
.lj-steps *::before,
.lj-steps *::after {
  box-sizing: border-box;
}

.lj-wrap {
  margin: 0 auto;
}

/* Header */
.lj-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px 40px;
  flex-wrap: wrap;
  margin-bottom: clamp(36px, 5vw, 56px);
}

.lj-title {
  margin: 0;
  max-width: 17em;
  font-size: clamp(26px, 4.2vw, 42px);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--lj-ink);
  text-wrap: balance;
}

.lj-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 26px;
  border: none;
  cursor: pointer;
  border-radius: 999px;
  background: var(--lj-teal-dark);
  color: #fff;
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  box-shadow: 0 10px 24px -10px rgba(6, 112, 122, 0.7);
  transition:
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.lj-btn svg {
  width: 18px;
  height: 18px;
  transition: transform 0.2s ease;
}

.lj-btn:hover {
  background: #055962;
  transform: translateY(-2px);
  box-shadow: 0 14px 28px -10px rgba(6, 112, 122, 0.8);
}

.lj-btn:hover svg {
  transform: translateX(4px);
}

.lj-btn:focus-visible {
  outline: 3px solid var(--lj-teal);
  outline-offset: 3px;
}

/* Daftar langkah */
.lj-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--lj-gap);
}

.lj-step {
  display: flex;
  flex-direction: column;
  gap: 20px;
  animation: lj-rise 0.6s ease both;
}

.lj-step:nth-child(2) {
  animation-delay: 0.08s;
}

.lj-step:nth-child(3) {
  animation-delay: 0.16s;
}

.lj-step:nth-child(4) {
  animation-delay: 0.24s;
}

@keyframes lj-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* Nomor + garis penghubung */
.lj-node {
  display: flex;
  align-items: center;
}

.lj-num {
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--lj-teal-dark);
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  box-shadow: 0 0 0 6px rgba(0, 191, 203, 0.18);
}

.lj-node::after {
  content: '';
  flex: 1;
  margin: 0 -12px 0 14px;
  border-top: 2px dashed var(--lj-line);
}

.lj-step:last-child .lj-node::after {
  display: none;
}

/* Kartu */
.lj-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 28px 26px 26px;
  background: #fff;
  border: 1px solid rgba(6, 112, 122, 0.12);
  border-radius: 24px;
  box-shadow:
    0 1px 2px rgba(7, 49, 58, 0.04),
    0 18px 36px -20px rgba(7, 49, 58, 0.22);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;
}

.lj-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 1px 2px rgba(7, 49, 58, 0.04),
    0 26px 44px -22px rgba(7, 49, 58, 0.32);
}

.lj-ico {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: rgba(0, 191, 203, 0.14);
  color: var(--lj-teal-dark);
}

.lj-ico svg {
  width: 24px;
  height: 24px;
}

.lj-card h3 {
  margin: 20px 0 10px;
  font-size: 20px;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--lj-ink);
}

.lj-desc {
  margin: 0 0 24px;
  font-size: 15px;
  line-height: 1.7;
  text-align: left;
}

.lj-points {
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px solid rgba(6, 112, 122, 0.14);
}

.lj-points-label {
  display: block;
  margin-bottom: 12px;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--lj-teal-dark);
}

.lj-points ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.lj-points li {
  display: grid;
  grid-template-columns: 22px 1fr;
  gap: 10px;
  align-items: start;
  font-size: 14px;
  line-height: 1.5;
  font-weight: 600;
  color: var(--lj-ink);
}

.lj-points li svg {
  width: 22px;
  height: 22px;
  padding: 4px;
  border-radius: 50%;
  background: rgba(0, 191, 203, 0.18);
  color: var(--lj-teal-dark);
}

/* Kartu foto (langkah 4): langit teal menyatu dengan foto */
.lj-card--photo {
  padding: 0;
  overflow: hidden;
  background: var(--lj-teal);
  border: 0;
  justify-content: space-between;
}

.lj-card--photo h3 {
  margin: 0;
  padding: 28px 26px 12px;
  font-size: 22px;
  color: var(--lj-ink);
}

.lj-sky {
  display: none;
}

.lj-photo-img {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 356 / 340;
  object-fit: cover;
  margin-top: 16px;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 14%);
  mask-image: linear-gradient(to bottom, transparent 0, #000 14%);
}

/* Desktop: matahari lembut mengisi langit pada kartu foto yang tinggi */
@media (min-width: 1060px) {
  .lj-sky {
    display: block;
    flex: 1;
    position: relative;
  }
  .lj-sky::after {
    content: '';
    position: absolute;
    right: 30px;
    top: 50%;
    width: 140px;
    height: 140px;
    margin-top: -70px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
  }
}

/* Tablet: 2 kolom */
@media (max-width: 1059px) {
  .lj-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 40px;
  }
  .lj-step:nth-child(2n) .lj-node::after {
    display: none;
  }
}

/* Ponsel: 1 kolom dengan garis vertikal */
@media (max-width: 639px) {
  .lj-steps {
    padding-left: 16px;
    padding-right: 16px;
  }
  .lj-list {
    grid-template-columns: 1fr;
    row-gap: var(--lj-gap);
  }
  .lj-step {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    column-gap: 14px;
  }
  .lj-node {
    flex-direction: column;
    align-self: stretch;
  }
  .lj-node::after,
  .lj-step:nth-child(2n) .lj-node::after {
    display: block;
    margin: 8px 0 calc(var(--lj-gap) * -1 - 8px);
    border-top: 0;
    border-left: 2px dashed var(--lj-line);
  }
  .lj-step:last-child .lj-node::after {
    display: none;
  }
  .lj-card {
    padding: 24px 22px;
  }
  .lj-card--photo {
    padding: 0;
  }
  .lj-btn {
    width: 100%;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lj-step {
    animation: none;
  }
  .lj-card,
  .lj-btn,
  .lj-btn svg {
    transition: none;
  }
}
/* ===== CTA kolase — Opsi 1: kartu terpisah di atas kolase (sesuai kolase-cta.html) ===== */
.cl {
  --cl-ink: #0c2b36;
  --cl-text: #4b6169;
  --cl-teal: #00bfcb;
  --cl-teal-dark: #077c87;
  --cl-deep: #0a4b55;
  --cl-sky: #72e4ec;
  --cl-font: 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;

  font-family: var(--cl-font);
  color: var(--cl-text);
}

.cl *,
.cl *::before,
.cl *::after {
  box-sizing: border-box;
}

/* ---------- Kolase (mosaik foto) ---------- */
.cl-mosaic {
  display: grid;
  gap: 6px;
  background: var(--cl-sky);
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: 1fr 1fr;
  grid-template-areas:
    'ban ban ban rai'
    'sel sel han rai';
}

.cl-t {
  min-height: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.cl-t--sel {
  grid-area: sel;
  background-position: 50% 12%;
}

.cl-t--han {
  grid-area: han;
  background-position: 60% 30%;
}

.cl-t--rai {
  grid-area: rai;
}

/* Pita brand di kolase */
.cl-ban {
  grid-area: ban;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 0 18px;
  background: var(--cl-sky);
}

.cl-ban-copy {
  display: grid;
  justify-items: center;
  gap: 12px;
  width: 250px;
  text-align: center;
}

.cl-logo {
  display: block;
  width: 92px;
  height: 92px;
  padding: 12px;
  border-radius: 50%;
  object-fit: contain;
  background: #fff;
  box-shadow: 0 8px 20px -10px rgba(12, 43, 54, 0.5);
}

.cl-ban-copy p {
  margin: 0;
  font-size: 15.5px;
  line-height: 1.5;
  font-weight: 700;
  letter-spacing: 0.02em;
  /* Baris baru dari teks terjemahan (\n) */
  white-space: pre-line;
  text-wrap: balance;
  color: var(--cl-ink);
}

.cl-hearts {
  position: relative;
  flex: none;
  width: 96px;
  height: 170px;
}

.cl-hearts svg {
  position: absolute;
  display: block;
}

.cl-hearts svg:first-child {
  width: 88px;
  top: 6px;
  right: 0;
  transform: rotate(-12deg);
}

.cl-hearts svg:last-child {
  width: 68px;
  bottom: 6px;
  left: 0;
  transform: rotate(10deg);
}

/* ---------- Teks & tombol ---------- */
/* Konten CMS: paksa warna gelap (menimpa warna putih inline dari editor) */
.cl-copy,
.cl-copy :deep(*) {
  color: var(--cl-text) !important;
  background: transparent !important;
}

.cl-copy {
  margin: 0 0 26px;
  font-size: 16.5px;
  line-height: 1.75;
  overflow-wrap: break-word;
}

.cl-copy :deep(p) {
  margin: 0 0 12px;
}

.cl-copy :deep(> :last-child) {
  margin-bottom: 0;
}

/* Judul (.cl-title): elemen pertama bila ada lebih dari satu, heading, atau teks tebal */
.cl-copy :deep(> :first-child:not(:only-child)),
.cl-copy :deep(h1),
.cl-copy :deep(h2),
.cl-copy :deep(h3),
.cl-copy :deep(strong),
.cl-copy :deep(b) {
  color: var(--cl-ink) !important;
  font-weight: 800;
}

.cl-copy :deep(> :first-child:not(:only-child)),
.cl-copy :deep(h1),
.cl-copy :deep(h2),
.cl-copy :deep(h3) {
  display: block;
  margin: 0 0 14px;
  font-size: clamp(26px, 2.8vw, 34px);
  line-height: 1.18;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.cl-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 26px;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  font: 700 15px/1 var(--cl-font);
  text-decoration: none;
  transition:
    transform 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.cl-btn svg {
  width: 18px;
  height: 18px;
  transition: transform 0.2s ease;
}

.cl-btn:hover {
  transform: translateY(-2px);
}

.cl-btn:hover svg {
  transform: translateX(4px);
}

.cl-btn:focus-visible {
  outline: 3px solid var(--cl-teal);
  outline-offset: 3px;
}

.cl-btn--solid {
  background: var(--cl-teal-dark);
  color: #fff;
  box-shadow: 0 12px 24px -12px rgba(7, 124, 135, 0.8);
}

.cl-btn--solid:hover {
  background: #055962;
}

/* ---------- Opsi 1: kartu terpisah di atas kolase ---------- */
.cl-v1 {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 440px;
  padding: 40px 32px;
  border-radius: 32px;
  overflow: hidden;
}

.cl-v1 .cl-mosaic {
  position: absolute;
  inset: 0;
}

.cl-v1 .cl-card {
  position: relative;
  z-index: 1;
  width: min(480px, 100%);
  padding: 34px 36px 36px;
  background: #fff;
  border-radius: 26px;
  box-shadow: 0 30px 60px -24px rgba(7, 40, 48, 0.6);
}

/* ---------- Laptop kecil: hati disembunyikan agar tidak tertutup kartu ---------- */
/* ---------- Laptop: kartu & teks pita sedikit diperkecil ---------- */
@media (max-width: 1239px) {
  .cl-v1 .cl-card {
    width: min(420px, 100%);
  }
  .cl-ban {
    padding: 0 14px;
  }
  .cl-ban-copy {
    width: 220px;
  }
  .cl-ban-copy p {
    font-size: 14px;
  }
}

/* Teks pita disembunyikan agar tidak tertutup kartu (tampil lagi di ponsel) */
@media (max-width: 1099px) {
  .cl-ban-copy {
    width: auto;
  }
  .cl-ban-copy p {
    display: none;
  }
}

/* Tablet sempit: logo juga disembunyikan agar tidak tertutup kartu */
@media (max-width: 799px) {
  .cl-ban-copy {
    display: none;
  }
}

@media (max-width: 1199px) {
  .cl-hearts {
    display: none;
  }
}

/* ---------- Tablet ---------- */
@media (max-width: 959px) {
  .cl-v1 {
    padding: 32px 24px;
  }
  .cl-v1 .cl-card {
    width: min(420px, 100%);
  }
  .cl-ban-copy {
    width: auto;
  }
  .cl-ban-copy p {
    display: none;
  }
  .cl-logo {
    width: 76px;
    height: 76px;
    padding: 10px;
  }
}

/* ---------- Ponsel: kolase di atas, teks di bawah ---------- */
@media (max-width: 679px) {
  .cl-mosaic {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto clamp(140px, 38vw, 220px) clamp(130px, 34vw, 200px);
    grid-template-areas:
      'ban ban'
      'sel han'
      'rai rai';
  }
  .cl-t--rai {
    background-position: 50% 38%;
  }
  /* Pita brand ringkas di atas foto: logo + teks Jepang + hati */
  .cl-ban {
    justify-content: center;
    gap: 14px;
    padding: 16px 16px 14px;
  }
  .cl-ban-copy {
    display: flex;
    align-items: center;
    gap: 14px;
    width: auto;
    text-align: left;
  }
  .cl-ban-copy p {
    display: block;
    font-size: clamp(12.5px, 3.6vw, 15px);
    line-height: 1.55;
  }
  .cl-logo {
    flex: none;
    width: 64px;
    height: 64px;
    padding: 8px;
  }
  .cl-hearts {
    display: block;
    width: 52px;
    height: 64px;
  }
  .cl-hearts svg:first-child {
    width: 40px;
    top: 0;
  }
  .cl-hearts svg:last-child {
    width: 30px;
    bottom: 0;
  }
  .cl-v1 {
    display: block;
    min-height: 0;
    padding: 0;
    overflow: hidden;
    border-radius: 26px;
    /* Sama dengan warna sela-sela foto agar menyatu */
    background: var(--cl-sky);
  }
  .cl-v1 .cl-mosaic {
    position: relative;
    inset: auto;
  }
  .cl-v1 .cl-card {
    width: auto;
    margin: -36px 6px 6px;
    padding: 26px 22px 24px;
    border-radius: 22px;
    box-shadow: 0 -10px 30px -18px rgba(7, 40, 48, 0.45);
  }
  .cl-btn {
    width: 100%;
    justify-content: center;
  }
  .cl-copy {
    font-size: 16px;
  }
}

/* Layar sangat kecil: semua elemen pita diperkecil agar hati tetap tampil */
@media (max-width: 409px) {
  .cl-ban {
    gap: 8px;
    padding: 14px 12px 12px;
  }
  .cl-ban-copy {
    gap: 10px;
  }
  .cl-ban-copy p {
    font-size: clamp(11px, 3.3vw, 13px);
    letter-spacing: 0;
  }
  .cl-logo {
    width: 52px;
    height: 52px;
    padding: 6px;
  }
  .cl-hearts {
    width: 40px;
    height: 52px;
  }
  .cl-hearts svg:first-child {
    width: 32px;
  }
  .cl-hearts svg:last-child {
    width: 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cl-btn,
  .cl-btn svg {
    transition: none;
  }
}
</style>
