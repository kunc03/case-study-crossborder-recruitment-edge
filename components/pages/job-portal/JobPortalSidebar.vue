<script lang="ts" setup>
import IconSearchStatus from '@/components/icon/SearchStatus.vue';
import IconFirstLine from '@/components/icon/FirstLine.vue';
import IconClipboard from '@/components/icon/Clipboard.vue';
import IconEnvelopePen from '@/components/icon/EnvelopePen.vue';
import IconBriefcaseTimer from '@/components/icon/BriefcaseTimer.vue';

const { locale } = useI18n();
const landingPageStore = useLandingPageStore();
const { socialMedia, guides } = storeToRefs(landingPageStore);

onMounted(async () => {
  await landingPageStore.getSocialMedia();
  await landingPageStore.getGuides(locale.value);
});

watch(locale, (newLang) => {
  landingPageStore.getGuides(newLang);
});
</script>

<template>
  <div class="space-y-6">
    <!-- Job Application Tips & Guides -->
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h3 class="mb-4 text-xl font-bold text-gray-900">{{ $t('job_portal.sidebar.tips_title') }}</h3>
      <ul class="space-y-3">
        <li v-for="(tip, index) in guides" :key="index" class="flex items-center gap-3">
          <div class="text-primary-500 flex h-7 w-7 items-center justify-center text-sm font-bold">
            {{ index + 1 }}
          </div>

          <a :href="`/guides/${tip.slug}`" class="hover:text-primary-500 text-base text-gray-700">
            {{ tip.title }}
          </a>
        </li>
      </ul>
    </div>

    <!-- Contact Us on LINE -->
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h3 class="mb-4 text-center text-xl font-bold text-gray-900">{{ $t('footer.line.text') }}</h3>
      <div class="mb-6 border-t border-gray-200"></div>
      <div class="flex flex-col items-center">
        <!-- QR Code - replace with actual QR code image -->
        <div class="mb-6 flex h-48 w-48 items-center justify-center rounded-lg border-2 border-gray-200 bg-white">
          <img src="/images/qr-code.svg" alt="LINE QR Code" class="h-full w-full object-contain" />
        </div>
        <PButton :label="$t('footer.line.button')" class="bg-primary-500 w-full px-8 py-2.5 text-white" />
      </div>
    </div>

    <!-- Find us on social media -->
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h3 class="mb-4 text-xl font-bold text-gray-900">{{ $t('job_portal.sidebar.social_title') }}</h3>
      <ul class="space-y-3">
        <li v-for="(social, index) in socialMedia" :key="index" class="flex items-center gap-3">
          <a
            :href="social.url"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-3 transition-colors hover:opacity-80"
          >
            <div class="flex h-8 w-8 items-center justify-center rounded-full">
              <img :src="social.icon" :alt="social.name" class="h-full w-full object-contain" />
            </div>
            <span class="text-base text-gray-700">{{ social.name }}</span>
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped></style>
