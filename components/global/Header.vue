<script lang="ts" setup>
import IconLogout from '@/components/icon/Logout.vue';
import IconBookmark from '@/components/icon/Bookmark.vue';
import IconClipboard from '@/components/icon/Clipboard.vue';
import type { MenuEmits, MenuMethods, MenuProps, MenuSlots } from 'primevue/menu';
import type { Component } from 'vue';
import IconUser from '~/components/icon/User.vue';
import IconBriefcase from '~/components/icon/Briefcase.vue';
import IconDollarCircle from '~/components/icon/DollarCircle.vue';
import IconWarning from '~/components/icon/Warning.vue';

import { PAGE, type Profile } from '~/types/auth';
import { getImageUrl } from '~/composables/useSupabase';

import type { MenuItem } from 'primevue/menuitem';

interface CustomMenuItem extends MenuItem {
  color?: string;
  iconComp?: Component;
}

const authStore = useAuthStore();
const route = useRoute();
const landingPageStore = useLandingPageStore();
const { landingPage } = storeToRefs(landingPageStore);
const { modalAuth, page, showDropdown, isAuthenticated, user, loading, confirmLogout, viewportWidth } =
  storeToRefs(authStore);
const { locale, setLocale } = useI18n();

const isMounted = ref(false);
onMounted(() => {
  isMounted.value = true;
});

const items = computed<CustomMenuItem[]>(() => [
  {
    label: 'header.view_profile',
    iconComp: IconUser,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/profile');
    },
  },
  {
    label: 'header.portfolio',
    iconComp: IconClipboard,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/portfolio');
    },
  },
  {
    label: 'header.applied_jobs',
    iconComp: IconBriefcase,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/applied-job');
    },
  },
  {
    label: 'header.archive_jobs',
    iconComp: IconBookmark,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/archive-jobs');
    },
  },
  {
    label: 'header.payment_history',
    iconComp: IconDollarCircle,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/payment-history');
    },
  },
  {
    label: 'header.violations',
    iconComp: IconWarning,
    color: 'var(--color-primary-500)',
    command: () => {
      navigateTo('/violations');
    },
  },
  {
    label: 'header.logout',
    iconComp: IconLogout,
    color: 'var(--color-red-500)',
    command: () => {
      confirmLogout.value = true;
    },
  },
]);

const displayName = computed(() => {
  return user.value?.full_name || user.value?.email || '';
});

const firstNameInitial = computed(() => {
  const name = user.value?.full_name || user.value?.email || '';
  return name.charAt(0).toUpperCase();
});

const menu = ref<MenuMethods | null>(null);
const isMenuOpen = ref(false);
const showMobileMenu = ref(false);

const toggleDropdown = (event: Event) => {
  if (menu.value) {
    menu.value.toggle(event);
  }
};

interface LangItem {
  label: string;
  code: string;
  icon: string;
}

const langMenu = ref<MenuMethods | null>(null);
const isLangMenuOpen = ref(false);
const languages: LangItem[] = [
  {
    label: '日本語',
    code: 'ja',
    icon: '/images/japan.svg',
  },
  {
    label: 'English',
    code: 'en',
    icon: '/images/united-kingdom.svg',
  },
  {
    label: 'Bahasa Indonesia',
    code: 'id',
    icon: '/images/indonesia-flag.svg',
  },
  {
    label: 'Tiếng Việt',
    code: 'vi',
    icon: '/images/vietnam-flag.svg',
  },
];

const currentLang = computed(() => {
  return languages.find((l) => l.code === locale.value) || languages[0];
});

const changeLanguage = async (code: string) => {
  await setLocale(code as 'en' | 'id' | 'vi' | 'ja');
};

const toggleLangMenu = (event: Event) => {
  if (langMenu.value) {
    langMenu.value.toggle(event);
  }
};

const showLangMobile = ref(false);

watch(
  route,
  () => {
    showDropdown.value = false;
  },
  { deep: true, immediate: true },
);
</script>
<template>
  <div class="sticky top-0 z-50 h-[70px] bg-white shadow lg:h-[81px]">
    <div class="mx-auto flex h-full w-full max-w-[1600px] items-center justify-between px-4">
      <NuxtLink to="/" class="h-11 lg:h-15">
        <img
          :src="getImageUrl(landingPage?.header_logo || '') || '/images/kb-logo.svg'"
          alt="Logo Kakehashi"
          class="h-full"
        />
      </NuxtLink>
      <div class="hidden h-full items-center gap-6 lg:flex">
        <NuxtLink to="/" class="nav-link" active-class="active">{{ $t('header.home') }}</NuxtLink>
        <NuxtLink
          to="/why-kakehashi"
          class="nav-link"
          active-class="active"
          :class="{ active: $route.path.startsWith('/why-kakehashi') }"
        >
          {{ $t('header.why_kakehashi') }}
        </NuxtLink>
        <NuxtLink
          to="/news"
          class="nav-link"
          active-class="active"
          :class="{ active: $route.path.startsWith('/news') }"
          >{{ $t('header.news') }}</NuxtLink
        >
        <NuxtLink
          to="/job"
          class="nav-link"
          active-class="active"
          :class="{ active: $route.path === '/job' || $route.path.startsWith('/job/') }"
        >
          {{ $t('header.job_portal') }}
        </NuxtLink>
        <NuxtLink
          to="/job-lists"
          class="nav-link"
          active-class="active"
          :class="{ active: $route.path.startsWith('/job-lists') }"
        >
          {{ $t('header.job_lists') }}
        </NuxtLink>
        <NuxtLink to="/company" class="nav-link" active-class="active">{{ $t('header.company') }}</NuxtLink>
        <NuxtLink to="/faq" class="nav-link" active-class="active">{{ $t('header.faq') }}</NuxtLink>
        <NuxtLink class="nav-link hidden">About Us</NuxtLink>
        <NuxtLink class="nav-link hidden">Contact Us</NuxtLink>

        <div class="relative">
          <button
            class="flex items-center gap-2 px-2 py-1 transition-colors hover:bg-gray-50 lg:h-full lg:py-0"
            aria-haspopup="true"
            aria-controls="lang_menu"
            @click="toggleLangMenu"
          >
            <img :src="currentLang.icon" class="h-6 w-6 rounded-full object-cover" />
            <span class="text-sm font-semibold text-black">{{ currentLang.label }}</span>
            <IconTriangleDown class="transition-transform duration-200" :class="{ 'rotate-180': isLangMenuOpen }" />
          </button>
          <PMenu
            id="lang_menu"
            ref="langMenu"
            :model="languages"
            :popup="true"
            class="!min-w-[150px]"
            @show="isLangMenuOpen = true"
            @hide="isLangMenuOpen = false"
          >
            <template #item="{ item }">
              <div
                class="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm hover:bg-gray-100"
                @click="changeLanguage((item as unknown as LangItem).code)"
              >
                <img :src="(item as unknown as LangItem).icon" class="h-5 w-5 rounded-full object-cover" />
                <span class="font-medium text-gray-700">{{ (item as unknown as LangItem).label }}</span>
              </div>
            </template>
          </PMenu>
        </div>
        <PButton
          v-if="!isAuthenticated"
          :label="$t('header.apply_now')"
          class="px-8"
          @click="authStore.handleApplyNow"
        />
        <ClientOnly>
          <div class="flex items-center gap-4">
            <PButton
              v-if="!isAuthenticated"
              :label="$t('header.login')"
              severity="primary"
              outlined
              class="!bg-white px-8"
              @click="authStore.showModal(PAGE.LOGIN)"
            />
            <PButton
              v-else
              severity="secondary"
              text
              class="border-line-300 overflow-hidden rounded-full border !bg-white"
              aria-haspopup="true"
              aria-controls="overlay_menu"
              @click="toggleDropdown"
            >
              <div class="-m-[7px] flex items-center gap-2 truncate">
                <PAvatar
                  v-if="!user?.picture"
                  :label="firstNameInitial"
                  shape="circle"
                  class="flex-none"
                  style="background-color: #ece9fc; color: #2a1261; width: 40px; height: 40px"
                />
                <img
                  v-if="user?.picture"
                  :key="user?.picture"
                  :src="getImageUrl(user?.picture)"
                  class="flex-none rounded-full object-cover"
                  style="width: 40px; height: 40px"
                />
                <div class="w-full max-w-[85px] truncate text-sm font-semibold text-black">
                  {{ displayName }}
                </div>
                <div>
                  <IconChevronDown class="transition ease-in-out" :class="{ 'rotate-180': isMenuOpen }" />
                </div>
              </div>
            </PButton>
            <!-- Cross-portal CTA (求人掲載 / Post a Job) hidden when user is authenticated -->
          </div>
        </ClientOnly>
        <PMenu
          id="overlay_menu"
          ref="menu"
          :model="items"
          :popup="true"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <template #item="{ item }">
            <div
              class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-gray-100"
              :style="{ color: (item as CustomMenuItem).color }"
              @click="(item as CustomMenuItem).command?.({ originalEvent: $event as Event, item })"
            >
              <component :is="(item as CustomMenuItem).iconComp" class="h-5 w-5" />
              <h5 class="font-semibold">{{ $t((item as CustomMenuItem).label as string) }}</h5>
            </div>
          </template>
        </PMenu>
      </div>
      <div class="block lg:hidden">
        <PButton
          severity="secondary"
          variant="text"
          aria-label="Filter"
          class="text-black"
          @click="showDropdown = !showDropdown"
        >
          <IconMenu v-if="!showDropdown" />
          <IconClose v-else />
        </PButton>
      </div>
    </div>
  </div>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="opacity-0 -translate-y-4"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-4"
  >
    <div
      v-if="showDropdown"
      class="fixed inset-x-0 top-[70px] bottom-0 z-40 flex flex-col bg-white px-4 py-8 lg:hidden"
    >
      <div class="flex flex-1 flex-col items-start gap-6">
        <NuxtLink to="/" class="nav-link" active-class="active">{{ $t('header.home') }}</NuxtLink>
        <NuxtLink
          to="/why-kakehashi"
          class="nav-link"
          active-class="active"
          :class="{ active: $route.path.startsWith('/why-kakehashi') }"
        >
          {{ $t('header.why_kakehashi') }}
        </NuxtLink>
        <NuxtLink to="/news" class="nav-link" active-class="active">{{ $t('header.news') }}</NuxtLink>
        <NuxtLink to="/job" class="nav-link" active-class="active">{{ $t('header.job_portal') }}</NuxtLink>
        <NuxtLink to="/job-lists" class="nav-link" active-class="active">{{ $t('header.job_lists') }}</NuxtLink>
        <NuxtLink to="/faq" class="nav-link" active-class="active">{{ $t('header.faq') }}</NuxtLink>
        <NuxtLink class="nav-link hidden">About Us</NuxtLink>
        <NuxtLink class="nav-link hidden">Contact Us</NuxtLink>

        <!-- Mobile Language Selector -->
        <div class="w-full">
          <button
            class="flex w-full items-center justify-between p-1.5 transition-colors hover:bg-gray-50"
            @click="showLangMobile = !showLangMobile"
          >
            <div class="flex items-center gap-2">
              <img :src="currentLang.icon" class="h-6 w-6 rounded-full object-cover" />
              <span class="text-sm font-semibold text-black">{{ currentLang.label }}</span>
            </div>
            <IconTriangleDown class="transition-transform duration-200" :class="{ 'rotate-180': showLangMobile }" />
          </button>
          <Transition
            enter-active-class="transition-all duration-300 ease-out"
            enter-from-class="opacity-0 max-h-0"
            enter-to-class="opacity-100 max-h-48"
            leave-active-class="transition-all duration-200 ease-in"
            leave-from-class="opacity-100 max-h-48"
            leave-to-class="opacity-0 max-h-0"
          >
            <div v-if="showLangMobile" class="mt-2 flex flex-col gap-2 overflow-hidden pl-4">
              <button
                v-for="lang in languages"
                :key="lang.code"
                class="flex items-center gap-3 py-2 text-sm"
                @click="
                  changeLanguage(lang.code);
                  showLangMobile = false;
                "
              >
                <img :src="lang.icon" class="h-5 w-5 rounded-full object-cover" />
                <span class="font-medium text-gray-700">{{ lang.label }}</span>
              </button>
            </div>
          </Transition>
        </div>

        <div class="bg-line-300 h-px w-full"></div>

        <ClientOnly>
          <div v-if="!isAuthenticated" class="flex w-full flex-col gap-4">
            <div class="flex w-full items-center gap-4">
              <PButton :label="$t('header.apply_now')" class="flex-1 px-4" @click="authStore.handleApplyNow" />
              <PButton
                :label="$t('header.login')"
                severity="primary"
                outlined
                class="flex-1 !bg-white px-4"
                @click="authStore.showModal(PAGE.LOGIN)"
              />
            </div>
            <a href="/employer" target="_blank" class="w-full">
              <PButton label="求人掲載" severity="primary" outlined class="w-full !bg-white px-4" />
            </a>
          </div>
          <div v-else-if="isAuthenticated && viewportWidth < 1024" class="flex w-full flex-col gap-4">
            <div class="w-full">
              <button
                class="flex w-full items-center justify-between gap-2 p-3"
                @click="showMobileMenu = !showMobileMenu"
              >
                <div class="-m-[7px] flex items-center gap-2 truncate">
                  <PAvatar
                    v-if="!user?.picture"
                    :label="firstNameInitial"
                    shape="circle"
                    class="flex-none"
                    style="background-color: #ece9fc; color: #2a1261; width: 40px; height: 40px"
                  />
                  <img
                    v-if="user?.picture"
                    :key="user?.picture"
                    :src="getImageUrl(user?.picture)"
                    class="flex-none rounded-full object-cover"
                    style="width: 40px; height: 40px"
                  />
                  <div class="w-full max-w-[200px] truncate text-sm font-semibold text-black">
                    {{ displayName }}
                  </div>
                </div>
                <IconChevronDown class="transition-transform duration-200" :class="{ 'rotate-180': showMobileMenu }" />
              </button>

              <Transition
                enter-active-class="transition-all duration-300 ease-out"
                enter-from-class="opacity-0 max-h-0"
                enter-to-class="opacity-100 max-h-40"
                leave-active-class="transition-all duration-200 ease-in"
                leave-from-class="opacity-100 max-h-40"
                leave-to-class="opacity-0 max-h-0"
              >
                <div v-if="showMobileMenu" class="mt-4 flex flex-col gap-4 overflow-hidden">
                  <button
                    v-for="item in items"
                    :key="item.label as string"
                    class="flex items-center gap-2 text-left text-sm font-medium"
                    :style="{ color: item.color }"
                    @click="item.command?.({ originalEvent: $event as Event, item })"
                  >
                    <component :is="item.iconComp" class="h-5 w-5" />
                    {{ $t(item.label as string) }}
                  </button>
                </div>
              </Transition>
            </div>
            <!-- Cross-portal CTA (求人掲載 / Post a Job) hidden when user is authenticated on mobile -->
          </div>
          <PButton
            v-else-if="isAuthenticated && (viewportWidth as number) >= 1024"
            severity="secondary"
            text
            class="border-line-300 overflow-hidden rounded-full border !bg-white"
            aria-haspopup="true"
            aria-controls="overlay_menu"
            @click="toggleDropdown"
          >
            <div class="-m-[7px] flex items-center gap-2 truncate">
              <PAvatar
                v-if="!user?.picture"
                :label="firstNameInitial"
                shape="circle"
                class="flex-none"
                style="background-color: #ece9fc; color: #2a1261; width: 40px; height: 40px"
              />
              <img
                v-if="user?.picture"
                :key="user?.picture"
                :src="getImageUrl(user?.picture)"
                class="flex-none rounded-full object-cover"
                style="width: 40px; height: 40px"
              />
              <div class="w-full max-w-[85px] truncate text-sm font-semibold text-black">
                {{ displayName }}
              </div>
              <div>
                <IconChevronDown />
              </div>
            </div>
          </PButton>
        </ClientOnly>
      </div>
    </div>
  </Transition>

  <ClientOnly>
    <PDialog
      v-if="(viewportWidth as number) >= 1024"
      v-model:visible="modalAuth"
      modal
      class="relative w-full max-w-[974px] border-none"
      pt:mask:class="px-10"
    >
      <template #container="{ closeCallback }">
        <button
          v-if="page === PAGE.LOGIN || page === PAGE.REGISTER"
          v-ripple
          type="button"
          class="!absolute -top-4 -right-4 z-10 cursor-pointer rounded-full bg-white p-2.5 text-black shadow-sm"
          @click="closeCallback"
        >
          <IconClose />
        </button>
        <div class="h-[600px] w-full lg:h-[700px]">
          <PagesAuthFormLogin v-if="page === PAGE.LOGIN" />
          <PagesAuthFormRegister v-else-if="page === PAGE.REGISTER" />
          <PagesAuthFormOtp v-else-if="page === PAGE.OTP" />
          <PagesAuthFormCompleteProfile v-else-if="page === PAGE.COMPLETE_PROFILE" />
          <PagesAuthFormForgotPassword v-else-if="page === PAGE.FORGOT_PASSWORD" />
          <PagesAuthFormUpdatePassword v-else-if="page === PAGE.UPDATE_PASSWORD" />
        </div>
      </template>
    </PDialog>
  </ClientOnly>

  <GlobalLogoutConfirm v-model:visible="confirmLogout" :loading="loading.logout" @confirm="authStore.logout()" />
</template>

<style scoped>
@import '~/assets/css/main.css';

.nav-link {
  @apply relative px-1.5 py-2 transition-all duration-300;
}

.nav-link::after {
  content: '';
  @apply bg-primary absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 transition-transform duration-300;
}

.nav-link:hover::after,
.nav-link.active::after {
  @apply scale-x-100;
}

.nav-link.active {
  @apply text-primary font-extrabold;
}

@media (min-width: 1024px) {
  .nav-link {
    @apply py-1;
  }
}
</style>
