<script setup lang="ts">
import { usePageBanner } from '~/composables/usePageBanner';
defineProps<{
  totalCount?: number;
}>();

const { imageUrl, overlayOpacity, onImageError } = usePageBanner('company');
</script>

<template>
  <header class="co-hero" :class="{ 'co-hero--image': imageUrl }">
    <template v-if="imageUrl">
      <img :src="imageUrl" class="co-hero-bg" alt="" aria-hidden="true" @error="onImageError" />
      <div class="co-hero-overlay" :style="{ opacity: overlayOpacity }"></div>
    </template>
    <div class="co-hero-inner">
      <h1>Companies</h1>
      <p v-if="totalCount !== undefined">{{ totalCount }} perusahaan mitra yang siap menyambut Anda di Jepang.</p>
      <p v-else>Perusahaan mitra yang siap menyambut Anda di Jepang.</p>
    </div>
  </header>
</template>

<style scoped>
.co-hero {
  position: relative;
  overflow: hidden;
  text-align: center;
  color: #fff;
  padding: clamp(56px, 8vw, 96px) 24px clamp(88px, 11vw, 128px);
  background: linear-gradient(135deg, #0a4b55 0%, #0b6670 55%, #0a8590 100%);
}
.co-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0.9;
  pointer-events: none;
  background:
    radial-gradient(
        circle at 50% 100%,
        transparent 0 13px,
        rgba(255, 255, 255, 0.08) 14px 15px,
        transparent 16px 23px,
        rgba(255, 255, 255, 0.08) 24px 25px,
        transparent 26px 33px,
        rgba(255, 255, 255, 0.08) 34px 35px,
        transparent 36px
      )
      0 0 / 70px 35px,
    radial-gradient(
        circle at 50% 100%,
        transparent 0 13px,
        rgba(255, 255, 255, 0.08) 14px 15px,
        transparent 16px 23px,
        rgba(255, 255, 255, 0.08) 24px 25px,
        transparent 26px 33px,
        rgba(255, 255, 255, 0.08) 34px 35px,
        transparent 36px
      )
      35px 17.5px / 70px 35px;
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, transparent 85%);
  mask-image: linear-gradient(to bottom, #000 0%, transparent 85%);
}
.co-hero::after {
  content: '';
  position: absolute;
  width: 440px;
  height: 440px;
  right: -140px;
  top: -200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 191, 203, 0.38), transparent 68%);
  pointer-events: none;
}
/* Custom banner dari admin (hanya aktif jika ada gambar) */
.co-hero-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
}
.co-hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #0a4b55 0%, #0b6670 55%, #0a8590 100%);
  pointer-events: none;
}
.co-hero--image::before,
.co-hero--image::after {
  z-index: 1;
}
.co-hero--image .co-hero-inner {
  z-index: 2;
}
.co-hero-inner {
  position: relative;
  z-index: 1;
  max-width: 720px;
  margin: 0 auto;
}
.co-hero h1 {
  margin: 0;
  font-size: clamp(38px, 6vw, 64px);
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.co-hero p {
  margin: 14px 0 0;
  font-size: clamp(15px, 1.7vw, 18px);
  color: rgba(255, 255, 255, 0.85);
}
</style>
