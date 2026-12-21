<script lang="ts" setup>
import { usecompanyLogoStore } from '~/stores/compageLogo';

// Inisialisasi store logo partner
const companyLogosStore = usecompanyLogoStore();
const { companyLogos } = storeToRefs(companyLogosStore);

// Fetch data partner dari backend
await companyLogosStore.getCompanyLogo();

// Helper untuk memperbanyak item jika data sedikit (mencegah blank space di layar lebar)
const ensureMinimumLogos = (list: string[], minCount = 8) => {
  if (!list.length) return [];
  let result = [...list];
  while (result.length < minCount) {
    result = [...result, ...list];
  }
  return result;
};

// Data transformation dengan penggandaan data minimum untuk looping seamless
const topLogos = computed(() => {
  const raw = companyLogos.value.filter((i) => i.type === 'ja').map((i) => i.image);
  return ensureMinimumLogos(raw, 8);
});

const bottomLogos = computed(() => {
  const raw = companyLogos.value.filter((i) => i.type === 'id').map((i) => i.image);
  return ensureMinimumLogos(raw, 8);
});
</script>

<template>
  <div class="relative mt-10 w-full md:mt-16">
    <!-- Top wave -->
    <div class="relative -mb-0.5 h-[40px] w-full overflow-hidden leading-[0] md:h-[80px]">
      <svg
        class="wave-svg absolute bottom-0 block h-full w-[200%]"
        viewBox="0 0 2880 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
      </svg>
    </div>

    <div class="relative z-1 bg-[#FEFAE9] py-10 md:py-20">
      <div class="mx-auto w-full max-w-[1241px] px-4">
        <h3 class="mb-4 text-center !text-[26px] font-extrabold md:!text-[32px]">{{ $t('home.partners.title') }}</h3>
        <p class="mx-auto max-w-[1030px] text-center text-sm font-medium text-neutral-700 md:text-base">
          {{ $t('home.partners.description') }}
        </p>

        <ClientOnly>
          <!-- Baris 1: Bergerak ke KIRI (partner 'ja') -->
          <div v-if="topLogos.length > 0" class="marquee-wrapper relative mt-10 flex w-full overflow-hidden py-2">
            <div class="marquee-track marquee-left flex items-center gap-12">
              <!-- Set 1 (List utama) -->
              <div class="flex shrink-0 items-center gap-12">
                <img
                  v-for="(item, index) in topLogos"
                  :key="`top-1-${index}`"
                  :src="item"
                  loading="lazy"
                  class="h-[70px] w-[130px] shrink-0 object-contain md:h-[95px] md:w-[170px]"
                />
              </div>
              <!-- Set 2 (Duplikasi untuk seamless loop) -->
              <div aria-hidden="true" class="flex shrink-0 items-center gap-12">
                <img
                  v-for="(item, index) in topLogos"
                  :key="`top-2-${index}`"
                  :src="item"
                  loading="lazy"
                  class="h-[70px] w-[130px] shrink-0 object-contain md:h-[95px] md:w-[170px]"
                />
              </div>
            </div>
          </div>

          <!-- Baris 2: Bergerak ke KANAN (partner 'id') -->
          <div v-if="bottomLogos.length > 0" class="marquee-wrapper relative mt-8 flex w-full overflow-hidden py-2">
            <div class="marquee-track marquee-right flex items-center gap-12">
              <!-- Set 1 (List utama) -->
              <div class="flex shrink-0 items-center gap-12">
                <img
                  v-for="(item, index) in bottomLogos"
                  :key="`bottom-1-${index}`"
                  :src="item"
                  loading="lazy"
                  class="h-[70px] w-[130px] shrink-0 object-contain md:h-[95px] md:w-[170px]"
                />
              </div>
              <!-- Set 2 (Duplikasi untuk seamless loop) -->
              <div aria-hidden="true" class="flex shrink-0 items-center gap-12">
                <img
                  v-for="(item, index) in bottomLogos"
                  :key="`bottom-2-${index}`"
                  :src="item"
                  loading="lazy"
                  class="h-[70px] w-[130px] shrink-0 object-contain md:h-[95px] md:w-[170px]"
                />
              </div>
            </div>
          </div>
        </ClientOnly>
      </div>
    </div>

    <!-- Bottom wave -->
    <div class="relative -mt-0.5 h-[40px] w-full rotate-180 overflow-hidden leading-[0] md:h-[80px]">
      <svg
        class="wave-svg absolute bottom-0 block h-full w-[200%]"
        viewBox="0 0 2880 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
      </svg>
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

/* Track container dengan lebar konten penuh & GPU compositing */
.marquee-track {
  display: flex;
  width: max-content;
  flex-shrink: 0;
  will-change: transform;
}

/* Animasi KIRI: 0% -> -50% (durasi 20s linear konsisten) */
.marquee-left {
  animation: marquee-scroll-left 20s linear infinite;
}

/* Animasi KANAN: -50% -> 0% (durasi 20s linear konsisten) */
.marquee-right {
  animation: marquee-scroll-right 20s linear infinite;
}

/* Pause animasi saat cursor hover */
.marquee-wrapper:hover .marquee-track {
  animation-play-state: paused;
}

@keyframes marquee-scroll-left {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}

@keyframes marquee-scroll-right {
  0% {
    transform: translateX(-50%);
  }
  100% {
    transform: translateX(0);
  }
}
</style>
