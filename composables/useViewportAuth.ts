import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';

export const useViewportAuth = (currentPage: PAGE) => {
  const authStore = useAuthStore();
  const { showModal, hideModal } = authStore;
  const { modalAuth } = storeToRefs(authStore);
  const viewportWidth = computed(() => window.innerWidth);

  const redirects = {
    [PAGE.LOGIN]: '/login',
    [PAGE.REGISTER]: '/register',
    [PAGE.OTP]: '/verification',
    [PAGE.COMPLETE_PROFILE]: '/profile/complete',
  };

  const checkViewportWidth = async () => {
    // If already in modal, don't do anything
    if (modalAuth.value) {
      return;
    }

    const currentWidth = window.innerWidth;
    if (currentWidth >= 1024) {
      showModal(currentPage);
      // Stay on current page, don't redirect
    } else {
      // Check if we are already on the target page to avoid circular navigation
      if (useRoute().path !== redirects[currentPage]) {
        await navigateTo(redirects[currentPage]);
      }
      hideModal();
    }
  };

  onMounted(async () => {
    // Only run viewport check if NOT already in modal
    if (!modalAuth.value) {
      window.addEventListener('resize', checkViewportWidth);
      checkViewportWidth();
    }
  });

  onUnmounted(() => {
    window.removeEventListener('resize', checkViewportWidth);
  });

  return { checkViewportWidth, viewportWidth };
};
