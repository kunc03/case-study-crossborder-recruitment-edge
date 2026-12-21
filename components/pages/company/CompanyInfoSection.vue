<script setup lang="ts">
import type { Company } from '~/types/company';
import IconBuildings from '@/components/icon/Buildings.vue';
import IconMarker from '@/components/icon/Marker.vue';
import IconFacebook from '@/components/icon/Facebook.vue';
import IconLinkedIn from '@/components/icon/LinkedIn.vue';
import IconInstagram from '@/components/icon/Instagram.vue';
import IconMail from '@/components/icon/Mail.vue';
import IconCall from '@/components/icon/Call.vue';

const props = defineProps<{
  company: Company | null;
  loading?: boolean;
}>();

const googleMapsEmbedUrl = computed(() => {
  if (props.company?.maps) {
    // If it's already an embed URL, use it directly
    if (props.company.maps.includes('embed')) {
      return props.company.maps;
    }
    // Otherwise, try to convert to embed URL
    const match = props.company.maps.match(/place\/([^/]+)/);
    if (match) {
      return `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2s${encodeURIComponent(match[1])}!5e0!3m2!1sen!2sjp!4v1234567890`;
    }
    return props.company.maps;
  }
  return null;
});

const fullAddress = computed(() => {
  if (!props.company) return '-';
  const parts = [props.company.company_address, props.company.city, props.company.prefecture].filter(Boolean);
  return parts.join(', ') || '-';
});

const socialMediaLinks = computed(() => {
  if (!props.company) return [];
  const links = [];
  if (props.company.facebook) {
    const username = props.company.facebook;
    const url = username.startsWith('http') ? username : `https://www.facebook.com/${username}`;
    links.push({ name: username, url, icon: 'facebook' });
  }
  if (props.company.twitter) {
    const username = props.company.twitter;
    const url = username.startsWith('http') ? username : `https://x.com/${username}`;
    links.push({ name: username, url, icon: 'twitter' });
  }
  if (props.company.linkedin) {
    const username = props.company.linkedin;
    const url = username.startsWith('http') ? username : `https://www.linkedin.com/in/${username}`;
    links.push({ name: username, url, icon: 'linkedin' });
  }
  if (props.company.instagram) {
    const username = props.company.instagram;
    const url = username.startsWith('http') ? username : `https://www.instagram.com/${username}`;
    links.push({ name: username, url, icon: 'instagram' });
  }
  return links;
});

onMounted(() => {
  console.log(props.company);
});
</script>

<template>
  <div class="divide-y divide-gray-200">
    <!-- Company Description -->
    <section class="space-y-3 pb-6">
      <div class="flex items-center gap-2">
        <IconBuildings class="text-primary-500 h-6 w-6" />
        <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.description_title') }}</p>
      </div>
      <div v-if="loading" class="space-y-2">
        <div class="h-4 w-full animate-pulse rounded bg-gray-200"></div>
        <div class="h-4 w-3/4 animate-pulse rounded bg-gray-200"></div>
        <div class="h-4 w-1/2 animate-pulse rounded bg-gray-200"></div>
      </div>
      <p v-else class="text-sm leading-relaxed text-gray-700">
        {{ company?.company_description || $t('company_detail.no_description') }}
      </p>
    </section>

    <!-- Location -->
    <section class="space-y-3 py-6">
      <div class="flex items-center gap-2">
        <IconMarker class="text-primary-500 h-6 w-6" />
        <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.location_title') }}</p>
      </div>
      <div class="space-y-2 text-sm text-gray-700 lg:flex lg:gap-6">
        <div>
          <p class="font-medium text-gray-500">{{ $t('company_detail.address_label') }}</p>
          <p>{{ fullAddress }}</p>
        </div>
        <div v-if="company?.postal_code">
          <p class="font-medium text-gray-500">{{ $t('company_detail.postal_code_label') }}</p>
          <p>{{ company.postal_code }}</p>
        </div>
        <div v-if="company?.prefecture">
          <p class="font-medium text-gray-500">{{ $t('company_detail.prefecture_label') }}</p>
          <p>{{ company.prefecture }}</p>
        </div>
      </div>
      <!-- Google Maps Embed -->
      <div v-if="googleMapsEmbedUrl" class="relative mt-4">
        <iframe
          :src="googleMapsEmbedUrl"
          class="h-[320px] w-full rounded-2xl border-0 lg:h-[420px]"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
          loading="lazy"
        ></iframe>
        <div class="absolute top-3 right-3 flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-md">
          <svg class="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
            />
          </svg>
          <span class="text-sm font-medium text-gray-700">{{ $t('company_detail.open_maps') }}</span>
        </div>
      </div>
      <a
        v-if="company?.maps"
        :href="company.maps"
        target="_blank"
        rel="noopener noreferrer"
        class="border-primary-500 text-primary-500 hover:border-primary-600 hover:text-primary-600 flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold transition-colors lg:mx-auto lg:w-fit"
      >
        <span>{{ $t('company_detail.view_on_google_maps') }}</span>
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
          />
        </svg>
      </a>
    </section>

    <!-- Social Media -->
    <section v-if="socialMediaLinks.length > 0" class="space-y-3 py-6">
      <div class="flex items-center gap-2">
        <IconMarker class="text-primary-500 h-6 w-6" />
        <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.social_media_title') }}</p>
      </div>
      <div class="grid grid-cols-1 gap-6 space-y-3 lg:grid-cols-4">
        <a
          v-for="social in socialMediaLinks"
          :key="social.name"
          :href="social.url"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-3 text-sm text-gray-700 transition-colors hover:text-gray-900"
        >
          <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
            <IconFacebook v-if="social.icon === 'facebook'" class="h-5 w-5 text-gray-700" />
            <IconLinkedIn v-else-if="social.icon === 'linkedin'" class="h-5 w-5 text-gray-700" />
            <IconInstagram v-else-if="social.icon === 'instagram'" class="h-5 w-5 text-gray-700" />
            <svg
              v-else-if="social.icon === 'twitter'"
              class="h-5 w-5 text-gray-700"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
              />
            </svg>
          </div>
          <span>{{ social.name }}</span>
        </a>
      </div>
    </section>

    <!-- Contact Information (Website, Email, Phone) -->
    <section
      v-if="company?.company_website || company?.email || company?.phone"
      class="grid grid-cols-1 gap-6 space-y-6 pt-6 lg:grid-cols-3"
    >
      <!-- Website -->
      <div v-if="company?.company_website" class="space-y-2">
        <div class="flex items-center gap-2">
          <svg class="text-primary-500 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
            />
          </svg>
          <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.website_title') }}</p>
        </div>
        <a
          :href="company.company_website"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary-600 hover:text-primary-700 block text-sm underline"
        >
          {{ company.company_website }}
        </a>
      </div>

      <!-- Contact Email -->
      <div v-if="company?.email" class="space-y-2">
        <div class="flex items-center gap-2">
          <IconMail class="text-primary-500 h-6 w-6" />
          <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.email_title') }}</p>
        </div>
        <a :href="`mailto:${company.email}`" class="text-primary-600 hover:text-primary-700 block text-sm underline">
          {{ company.email }}
        </a>
      </div>

      <!-- Phone Number -->
      <div v-if="company?.phone" class="space-y-2">
        <div class="flex items-center gap-2">
          <IconCall class="text-primary-500 h-6 w-6" />
          <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.phone_title') }}</p>
        </div>
        <a :href="`tel:${company.phone}`" class="text-primary-600 hover:text-primary-700 block text-sm underline">
          {{ company.phone }}
        </a>
      </div>
    </section>
  </div>
</template>
