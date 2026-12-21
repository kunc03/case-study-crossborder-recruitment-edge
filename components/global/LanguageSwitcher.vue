<script lang="ts" setup>
import type { MenuEmits, MenuMethods, MenuProps, MenuSlots } from 'primevue/menu';
import type { DefineComponent } from 'vue';
import IconChevronDown from '@/components/icon/ChevronDown.vue';

const menu = ref<DefineComponent<MenuProps, MenuSlots, MenuEmits, MenuMethods>>();
const { locale, setLocale } = useI18n();

const languages = [
  {
    code: 'en',
    label: 'English',
    flag: '/images/united-kingdom.svg',
    short: 'ENG',
  },
  {
    code: 'id',
    label: 'Bahasa Indonesia',
    flag: '/images/indonesia-flag.svg',
    short: 'IND',
  },
  {
    code: 'vi',
    label: 'Tiếng Việt',
    flag: '/images/vietnam-flag.svg',
    short: 'VIE',
  },
  {
    code: 'ja',
    label: '日本語',
    flag: '/images/japan.svg',
    short: 'JPN',
  },
];

const currentLang = computed(() => {
  return languages.find((lang) => lang.code === locale.value) || languages[0];
});

const items = languages.map((lang) => ({
  label: lang.label,
  flag: lang.flag,
  short: lang.short,
  command: async () => {
    await setLocale(lang.code as 'en' | 'id' | 'vi' | 'ja');
  },
}));

const toggleDropdown = (event: Event) => {
  if (menu.value) {
    menu.value.toggle(event);
  }
};
</script>

<template>
  <div class="relative">
    <PButton
      severity="secondary"
      text
      class="border-line-300 flex items-center gap-1.5 overflow-hidden rounded-full border !bg-white px-2 py-1.5"
      aria-haspopup="true"
      aria-controls="language_menu"
      @click="toggleDropdown"
    >
      <div class="flex items-center gap-1.5">
        <img :src="currentLang.flag" :alt="currentLang.label" class="h-5 w-5 rounded-full object-cover" />
        <span class="text-sm font-semibold text-black">{{ currentLang.short }}</span>
      </div>
      <IconChevronDown
        class="h-3 w-3 text-gray-600 transition ease-in-out"
        :class="{ 'rotate-180': menu?.overlayVisible }"
      />
    </PButton>
    <PMenu id="language_menu" ref="menu" :model="items" :popup="true">
      <template #item="{ item }">
        <div
          class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-gray-100"
          @click="item.command?.({ originalEvent: $event, item })"
        >
          <img :src="item.flag" :alt="item.label" class="h-5 w-5 rounded-full object-cover" />
          <h5 class="font-semibold">{{ item.label }}</h5>
        </div>
      </template>
    </PMenu>
  </div>
</template>
