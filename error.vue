<script setup lang="ts">
import type { NuxtError } from '#app';
import maintenanceImage from '~/assets/images/maintenance-page.svg';

const props = defineProps({
  error: Object as () => NuxtError,
});

const authStore = useAuthStore();
const landingPage = useLandingPageStore();

await landingPage.getLandingPage();

if (authStore.isAuthenticated) {
  authStore.getProfile();
}

const handleError = () => clearError({ redirect: '/' });
</script>

<template>
  <div class="flex min-h-screen w-full flex-col">
    <GlobalHeader />
    <div class="bg-neutral-0 flex flex-1 flex-col items-center justify-center gap-8 py-24 text-center">
      <img :src="maintenanceImage" alt="Maintenance Image" class="h-56 w-auto md:h-96" />
      <p class="w-11/12 text-xl font-semibold md:w-1/2 md:text-3xl lg:w-1/4">
        This Job Portal Page is under development
      </p>
    </div>
    <GlobalFooter />
    <PToast />
  </div>
</template>
