<script setup lang="ts">
import { PortfolioService } from '~/services/portfolio';
import { getImageUrl } from '~/composables/useSupabase';
import type {
  Portfolio,
  PortfolioForm as PortfolioFormPayload,
  PortfolioHobby,
  HobbyIcon,
  JapaneseLevel,
  PortfolioInputLang,
} from '~/types/portfolio';
import { PORTFOLIO_INPUT_LANG_LABELS, DEFAULT_PORTFOLIO_LANG } from '~/types/portfolio';
import { ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES } from '~/constants/featureFlags';

const props = withDefaults(
  defineProps<{
    initial?: Portfolio | null;
    saving?: boolean;
    disabled?: boolean;
  }>(),
  {
    initial: null,
    saving: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  submit: [payload: PortfolioFormPayload];
}>();

const { t, locale } = useI18n();
const toast = useToast();
const portfolioService = new PortfolioService();

const JAPANESE_LEVELS: JapaneseLevel[] = ['N1', 'N2', 'N3', 'N4', 'N5'];
const HOBBY_ICONS: HobbyIcon[] = ['hiking', 'reading', 'craft', 'music', 'cooking', 'sports', 'camera'];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
/** Hobby name is shown as a short label on the Portofolio, so keep it brief. */
const HOBBY_NAME_MAX = 30;

/** Options for the Japanese Level field's GlobalInputDropdown (the same styled-select component used everywhere else in the app). */
const japaneseLevelOptions = computed(() => [
  { label: t('portfolio.form.japanese_level_none'), value: '' },
  ...JAPANESE_LEVELS.map((lvl) => ({ label: lvl, value: lvl })),
]);

/**
 * Options for the Hobby icon field. This row has no room for a label above
 * the control (photo + icon + title all sit inline), so it uses bare
 * `<PSelect>` directly instead of `<GlobalInputDropdown>` (which always
 * renders a label paragraph) — same underlying PrimeVue Select component,
 * same classes, same custom scrollbar, just without the label wrapper.
 */
/**
 * Per-row hobby icon options: excludes icons already picked by OTHER hobby
 * rows (this row's own current icon stays selectable for itself), so the
 * same icon can't be assigned to two hobbies at once. There are only
 * HOBBY_ICONS.length (7) icons total, so once all hobbies are added the
 * last row(s) may legitimately have zero *other* choices left besides
 * their own current value — `canAddHobby` below stops a new, icon-less
 * hobby from ever being created in the first place.
 */
const hobbyIconOptionsFor = (index: number) => {
  const usedByOthers = new Set(form.hobbies.filter((_, i) => i !== index).map((h) => h.icon));
  return HOBBY_ICONS.filter((opt) => !usedByOthers.has(opt)).map((opt) => ({
    label: t(`portfolio.hobby_icons.${opt}`),
    value: opt,
  }));
};

/** No more than one hobby per available icon — once all HOBBY_ICONS are used, "+ Add Hobby" stops. */
const canAddHobby = computed(() => form.hobbies.length < HOBBY_ICONS.length);

const fileInput = ref<HTMLInputElement | null>(null);
const hobbyFileInput = ref<HTMLInputElement | null>(null);
const uploadingPhoto = ref(false);
const activeHobbyIndex = ref<number | null>(null);
/** Row whose hobby photo is currently uploading (shows a spinner in that row's photo tile). */
const uploadingHobbyIndex = ref<number | null>(null);
/** Turned on by the first Save attempt with an incomplete hobby, so errors don't show while the User is still filling in. */
const showHobbyErrors = ref(false);

/** Every hobby needs a photo, a category and a name. */
const isHobbyComplete = (h: PortfolioHobby) => Boolean(h.photo && h.icon && h.title.trim());
const hobbyHasError = (h: PortfolioHobby) => showHobbyErrors.value && !isHobbyComplete(h);

/**
 * UI locale (header language switcher) → Portofolio input language.
 * The UI supports more locales than the Portofolio can be written in, so
 * anything without a direct match (ja, zh, …) falls back to English.
 */
const LOCALE_TO_INPUT_LANG: Record<string, PortfolioInputLang> = { id: 'id', en: 'en', vi: 'vn' };

/**
 * Which language the User is writing this Portofolio in. On CREATE it simply
 * follows the language chosen in the header (no separate picker). Once
 * `props.initial` exists, the record's own `source_lang` is fixed (see
 * stores/portfolio.ts) and always wins, shown as a read-only badge.
 */
const sourceLang = computed<PortfolioInputLang>(() => {
  if (props.initial) return props.initial.source_lang || DEFAULT_PORTFOLIO_LANG;
  return LOCALE_TO_INPUT_LANG[locale.value] || 'en';
});

const form = reactive<PortfolioFormPayload>({
  photo: '',
  country: '',
  age_group: '',
  japanese_level: '',
  catchphrase: '',
  subheadline: '',
  experience_interest: '',
  strengths: '',
  desired_job_field: '',
  future_goal: '',
  self_pr: '',
  hobbies: [],
});

const resolvedPhotoUrl = computed(() => (form.photo ? getImageUrl(form.photo) : ''));

const resetFromInitial = () => {
  const initial = props.initial;
  form.photo = initial?.photo || '';
  form.country = initial?.country || '';
  form.age_group = initial?.age_group || '';
  form.japanese_level = (initial?.japanese_level as JapaneseLevel) || '';
  form.catchphrase = initial?.catchphrase || '';
  form.subheadline = initial?.subheadline || '';
  form.experience_interest = initial?.experience_interest || '';
  form.strengths = initial?.strengths || '';
  form.desired_job_field = initial?.desired_job_field || '';
  form.future_goal = initial?.future_goal || '';
  form.self_pr = initial?.self_pr || '';
  form.hobbies = (initial?.hobbies || []).map(
    (h): PortfolioHobby => ({
      id: h.id,
      icon: h.icon,
      title: h.title || '',
      photo: h.photo || null,
    }),
  );
};

watch(() => props.initial, resetFromInitial, { immediate: true });

const handlePhotoUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  if (file.size > MAX_PHOTO_SIZE) {
    toast.add({ severity: 'error', summary: 'Error', detail: t('portfolio.form.max_size'), life: 3000 });
    input.value = '';
    return;
  }

  uploadingPhoto.value = true;
  try {
    form.photo = await portfolioService.uploadPhoto(file, 'profile');
  } catch (error: unknown) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: (error as { message?: string })?.message || t('portfolio.form.upload_failed'),
      life: 3000,
    });
  } finally {
    uploadingPhoto.value = false;
    input.value = '';
  }
};

const addHobby = () => {
  if (!canAddHobby.value) return;
  const usedIcons = new Set(form.hobbies.map((h) => h.icon));
  const nextIcon = HOBBY_ICONS.find((opt) => !usedIcons.has(opt)) || HOBBY_ICONS[0];
  form.hobbies.push({ icon: nextIcon, title: '', photo: null });
};

const removeHobby = (index: number) => {
  form.hobbies.splice(index, 1);
};

const triggerHobbyUpload = (index: number) => {
  activeHobbyIndex.value = index;
  hobbyFileInput.value?.click();
};

const handleHobbyUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  const index = activeHobbyIndex.value;
  input.value = '';
  if (!file || index === null || !form.hobbies[index]) return;

  if (file.size > MAX_PHOTO_SIZE) {
    toast.add({ severity: 'error', summary: 'Error', detail: t('portfolio.form.max_size'), life: 3000 });
    return;
  }

  uploadingHobbyIndex.value = index;
  try {
    form.hobbies[index].photo = await portfolioService.uploadPhoto(file, 'hobby');
  } catch (error: unknown) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: (error as { message?: string })?.message || t('portfolio.form.upload_failed'),
      life: 3000,
    });
  } finally {
    uploadingHobbyIndex.value = null;
  }
};

const handleSubmit = () => {
  if (!form.photo) {
    toast.add({ severity: 'error', summary: 'Error', detail: t('portfolio.form.validation_photo'), life: 3000 });
    return;
  }
  if (!form.catchphrase.trim()) {
    toast.add({ severity: 'error', summary: 'Error', detail: t('portfolio.form.validation_catchphrase'), life: 3000 });
    return;
  }
  if (!form.hobbies.every(isHobbyComplete)) {
    showHobbyErrors.value = true;
    toast.add({ severity: 'error', summary: 'Error', detail: t('portfolio.form.validation_hobbies'), life: 3000 });
    return;
  }
  emit('submit', {
    ...form,
    // Only meaningful for a fresh Create — the store ignores this and uses the
    // existing record's own source_lang when editing (see stores/portfolio.ts).
    source_lang: sourceLang.value,
    hobbies: form.hobbies.map((h) => ({ ...h, title: h.title.trim() })),
  });
};
</script>

<template>
  <div class="space-y-6">
    <!-- Write-in language notices (only relevant when sync is disabled) -->
    <template v-if="!ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES">
      <div
        v-if="!initial && !disabled"
        class="flex items-start gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-500"
      >
        <i class="pi pi-globe mt-0.5"></i>
        <span>{{ t('portfolio.form.write_language_auto', { lang: PORTFOLIO_INPUT_LANG_LABELS[sourceLang] }) }}</span>
      </div>
      <div
        v-else-if="initial"
        class="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-500"
      >
        <i class="pi pi-lock"></i>
        {{ t('portfolio.form.write_language_locked', { lang: PORTFOLIO_INPUT_LANG_LABELS[sourceLang] }) }}
      </div>
    </template>

    <!-- Photo -->
    <div class="space-y-2">
      <label class="text-sm font-semibold text-neutral-700"
        >{{ t('portfolio.form.photo') }} <span v-if="!disabled" class="text-red-500">*</span></label
      >
      <div class="flex items-center gap-4">
        <div
          :class="[
            'flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-neutral-300 bg-neutral-100',
            disabled ? 'cursor-default' : 'cursor-pointer',
          ]"
          @click="!disabled && fileInput?.click()"
        >
          <img v-if="resolvedPhotoUrl" :src="resolvedPhotoUrl" class="h-full w-full object-cover" />
          <i v-else class="pi pi-user text-3xl text-neutral-300"></i>
        </div>
        <div v-if="!disabled">
          <PButton
            :label="uploadingPhoto ? t('portfolio.form.uploading') : t('portfolio.form.upload_photo')"
            :loading="uploadingPhoto"
            severity="secondary"
            outlined
            size="small"
            @click="fileInput?.click()"
          />
          <p class="mt-1.5 text-xs text-neutral-400">{{ t('portfolio.form.photo_hint') }}</p>
        </div>
      </div>
      <input
        ref="fileInput"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="hidden"
        @change="handlePhotoUpload"
      />
    </div>

    <!-- Catchphrase -->
    <div class="space-y-2">
      <label class="text-sm font-semibold text-neutral-700"
        >{{ t('portfolio.form.catchphrase') }} <span v-if="!disabled" class="text-red-500">*</span></label
      >
      <PTextarea
        v-model="form.catchphrase"
        rows="2"
        :disabled="disabled"
        :placeholder="t('portfolio.form.catchphrase_placeholder')"
        class="rounded-lg text-sm"
        auto-resize
        fluid
      />
    </div>

    <!-- Country / Age group / Japanese level -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="space-y-2">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.country') }}</label>
        <PInputText
          v-model="form.country"
          :disabled="disabled"
          :placeholder="t('portfolio.form.country_placeholder')"
          class="rounded-lg text-sm"
          fluid
        />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.age_group') }}</label>
        <PInputText
          v-model="form.age_group"
          :disabled="disabled"
          :placeholder="t('portfolio.form.age_group_placeholder')"
          class="rounded-lg text-sm"
          fluid
        />
      </div>
      <div class="portfolio-select">
        <GlobalInputDropdown
          v-model="form.japanese_level"
          name="japanese_level"
          :label="t('portfolio.form.japanese_level')"
          :options="japaneseLevelOptions"
          :disabled="disabled"
        />
      </div>
    </div>

    <!-- Additional profile text (company-facing showcase copy) -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.subheadline') }}</label>
        <PInputText
          v-model="form.subheadline"
          :disabled="disabled"
          :placeholder="t('portfolio.form.subheadline_placeholder')"
          class="rounded-lg text-sm"
          fluid
        />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.desired_job_field') }}</label>
        <PInputText
          v-model="form.desired_job_field"
          :disabled="disabled"
          :placeholder="t('portfolio.form.desired_job_field_placeholder')"
          class="rounded-lg text-sm"
          fluid
        />
      </div>
    </div>
    <div class="space-y-2">
      <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.experience_interest') }}</label>
      <PTextarea
        v-model="form.experience_interest"
        rows="2"
        :disabled="disabled"
        :placeholder="t('portfolio.form.experience_interest_placeholder')"
        class="rounded-lg text-sm"
        auto-resize
        fluid
      />
    </div>
    <div class="space-y-2">
      <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.strengths') }}</label>
      <PTextarea
        v-model="form.strengths"
        rows="2"
        :disabled="disabled"
        :placeholder="t('portfolio.form.strengths_placeholder')"
        class="rounded-lg text-sm"
        auto-resize
        fluid
      />
    </div>
    <div class="space-y-2">
      <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.future_goal') }}</label>
      <PTextarea
        v-model="form.future_goal"
        rows="2"
        :disabled="disabled"
        :placeholder="t('portfolio.form.future_goal_placeholder')"
        class="rounded-lg text-sm"
        auto-resize
        fluid
      />
    </div>
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.self_pr') }}</label>
        <span class="text-xs text-neutral-400">{{ form.self_pr.length }}/250</span>
      </div>
      <PTextarea
        v-model="form.self_pr"
        rows="3"
        maxlength="250"
        :disabled="disabled"
        :placeholder="t('portfolio.form.self_pr_placeholder')"
        class="rounded-lg text-sm"
        auto-resize
        fluid
      />
    </div>

    <!-- Hobbies — one card per hobby, laid out in a grid that grows to the right.
         Every field (photo, category, name) is required for each hobby added. -->
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-3">
        <label class="text-sm font-semibold text-neutral-700">{{ t('portfolio.form.hobbies') }}</label>
        <span v-if="!disabled" class="text-xs text-neutral-400"
          >{{ form.hobbies.length }}/{{ HOBBY_ICONS.length }}</span
        >
      </div>
      <p v-if="!disabled && !canAddHobby" class="text-xs text-neutral-400">
        {{ t('portfolio.form.hobby_icons_full') }}
      </p>

      <div
        v-if="form.hobbies.length || !disabled"
        class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      >
        <div
          v-for="(hobby, index) in form.hobbies"
          :key="hobby.id || `new-${index}`"
          :class="[
            'relative flex flex-col overflow-hidden rounded-xl border bg-white transition-colors',
            hobbyHasError(hobby) ? 'border-red-300' : 'border-neutral-200',
          ]"
        >
          <!--
            Photo area. Inline SVGs (not `pi pi-*`) because the primeicons font
            isn't loaded in this app, so icon-font glyphs render blank.
          -->
          <button
            v-if="!disabled"
            type="button"
            :title="hobby.photo ? t('portfolio.form.hobby_photo_change') : t('portfolio.form.hobby_photo_add')"
            :aria-label="hobby.photo ? t('portfolio.form.hobby_photo_change') : t('portfolio.form.hobby_photo_add')"
            :disabled="uploadingHobbyIndex === index"
            :class="[
              'group relative flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-1.5 transition-colors',
              hobby.photo
                ? 'bg-neutral-100'
                : showHobbyErrors && !hobby.photo
                  ? 'border-b-2 border-dashed border-red-300 bg-red-50 text-red-500'
                  : 'border-primary-200 bg-primary-50 text-primary-500 hover:bg-primary-100 border-b-2 border-dashed',
            ]"
            @click="triggerHobbyUpload(index)"
          >
            <template v-if="uploadingHobbyIndex === index">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="text-primary-500 h-7 w-7 animate-spin"
              >
                <path d="M21 12a9 9 0 1 1-6.2-8.56" stroke-linecap="round" />
              </svg>
              <span class="text-primary-500 text-xs font-medium">{{ t('portfolio.form.uploading') }}</span>
            </template>
            <template v-else-if="hobby.photo">
              <img :src="getImageUrl(hobby.photo)" class="absolute inset-0 h-full w-full object-cover" />
              <span
                class="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="h-6 w-6"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                <span class="text-xs font-semibold">{{ t('portfolio.form.hobby_photo_change') }}</span>
              </span>
            </template>
            <template v-else>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="h-8 w-8"
              >
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span class="text-sm font-semibold"
                >{{ t('portfolio.form.hobby_photo_upload') }} <span class="text-red-500">*</span></span
              >
              <span class="text-[11px] opacity-70">{{ t('portfolio.form.photo_hint') }}</span>
            </template>
          </button>
          <!-- Read-only photo -->
          <div v-else class="flex aspect-[4/3] w-full items-center justify-center bg-neutral-100 text-neutral-300">
            <img v-if="hobby.photo" :src="getImageUrl(hobby.photo)" class="h-full w-full object-cover" />
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-8 w-8"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
            </svg>
          </div>

          <!-- Remove -->
          <PButton
            v-if="!disabled"
            :aria-label="t('portfolio.form.remove_hobby')"
            :title="t('portfolio.form.remove_hobby')"
            severity="danger"
            size="small"
            rounded
            class="!absolute top-2 right-2 !h-8 !w-8 !border-0 !bg-white/90 !p-0 !text-red-500 shadow-sm hover:!bg-white"
            @click="removeHobby(index)"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="h-4 w-4"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
            </svg>
          </PButton>

          <!-- Fields (edit) -->
          <div v-if="!disabled" class="flex flex-col gap-3 p-3">
            <p v-if="showHobbyErrors && !hobby.photo" class="-mt-1 text-xs text-red-500">
              {{ t('portfolio.form.hobby_photo_required') }}
            </p>
            <div class="portfolio-select hobby-select">
              <GlobalInputDropdown
                v-model="hobby.icon"
                :name="`hobby_category_${index}`"
                :label="t('portfolio.form.hobby_category')"
                :options="hobbyIconOptionsFor(index)"
                :required="true"
                :invalid="showHobbyErrors && !hobby.icon"
                :error="showHobbyErrors && !hobby.icon ? t('portfolio.form.hobby_category_required') : ''"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <label :for="`hobby_name_${index}`" class="hobby-label">
                  {{ t('portfolio.form.hobby_name') }} <span class="text-red-500">*</span>
                </label>
                <span class="text-xs text-neutral-400">{{ hobby.title.length }}/{{ HOBBY_NAME_MAX }}</span>
              </div>
              <PInputText
                :id="`hobby_name_${index}`"
                v-model="hobby.title"
                :maxlength="HOBBY_NAME_MAX"
                :placeholder="t('portfolio.form.hobby_name_placeholder')"
                :invalid="showHobbyErrors && !hobby.title.trim()"
                class="rounded-lg text-sm"
                fluid
              />
              <PMessage v-if="showHobbyErrors && !hobby.title.trim()" severity="error" size="small" variant="simple">
                {{ t('portfolio.form.hobby_name_required') }}
              </PMessage>
            </div>
          </div>

          <!-- Details (read-only) -->
          <div v-else class="space-y-1 p-3">
            <p class="text-sm font-semibold break-words text-neutral-800">{{ hobby.title || '—' }}</p>
            <p class="text-xs text-neutral-500">{{ t(`portfolio.hobby_icons.${hobby.icon}`) }}</p>
          </div>
        </div>

        <!-- "Add hobby" card: always the last tile, so new hobbies appear to the right -->
        <button
          v-if="!disabled && canAddHobby"
          type="button"
          class="hover:border-primary-400 hover:bg-primary-50 hover:text-primary-600 flex min-h-[16rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 text-neutral-500 transition-colors"
          @click="addHobby"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-8 w-8"
          >
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          <span class="text-sm font-semibold">{{ t('portfolio.form.add_hobby') }}</span>
        </button>
      </div>
      <p v-else class="text-sm text-neutral-400">{{ t('portfolio.form.no_hobbies') }}</p>

      <input
        ref="hobbyFileInput"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="hidden"
        @change="handleHobbyUpload"
      />
    </div>

    <div v-if="!disabled" class="pt-2">
      <PButton
        :label="saving ? t('portfolio.form.saving') : t('portfolio.form.save')"
        :loading="saving"
        @click="handleSubmit"
      />
    </div>
  </div>
</template>

<style scoped>
/*
 * GlobalInputDropdown forwards its `class` prop straight onto PrimeVue
 * PSelect's OWN ROOT element (`.p-select`) — that's just how Vue attrs
 * fallthrough + PrimeVue's ptmi('root') work, nothing we changed. Its
 * `py-[1.25vw] sm:py-1.5` classes land there. But `.p-select-label`
 * (the actual text box, one level down) *also* ships its own built-in
 * vertical padding (0.5rem top/bottom) from PrimeVue's theme — the same
 * amount as this form's plain inputs' `py-2`. So Japanese Level ends up
 * with the wrapper's padding AND the label's padding stacked on top of
 * each other, roughly doubling its vertical padding versus Country /
 * Age Group's single layer, which is what made it visibly taller.
 * Fix: zero out the wrapper's own padding here so only the label's
 * built-in padding remains — that alone already matches `py-2` exactly.
 * Scoped to `.portfolio-select` only (used on the Japanese Level and Hobby
 * icon fields — the two PSelect usages in this form), so this fixes just
 * these fields in this one form; it never touches GlobalInputDropdown or
 * PSelect itself, so every other form in the app keeps its own look
 * untouched.
 */
.portfolio-select :deep(p) {
  font-size: 0.875rem; /* text-sm, matches the sibling <label> exactly */
  font-weight: 600; /* font-semibold */
  line-height: 1.25rem;
  color: var(--color-neutral-700);
  margin: 0;
}
.hobby-label,
.hobby-select :deep(p) {
  font-size: 0.75rem; /* text-xs — row-level labels sit one step below section labels */
  font-weight: 500;
  line-height: 1rem;
  color: var(--color-neutral-600);
}
.portfolio-select :deep(.p-select) {
  border-radius: 0.5rem; /* rounded-lg, matches sibling inputs */
  padding-top: 0; /* remove the wrapper's own py so it doesn't stack with .p-select-label's padding below */
  padding-bottom: 0;
}
.portfolio-select :deep(.p-select-label) {
  padding-top: 0.5rem; /* py-2, matches sibling inputs — now the ONLY vertical padding layer */
  padding-bottom: 0.5rem;
  font-size: 0.875rem; /* text-sm */
  line-height: 1.25rem;
}
</style>
