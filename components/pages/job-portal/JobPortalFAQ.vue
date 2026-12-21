<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { useFaqStore } from '~/stores/faq';

const { locale } = useI18n();
const faqStore = useFaqStore();
const { getAllFaqOnly } = faqStore;
const { faq } = storeToRefs(faqStore);

const panels = ref([]);
const panelStates = ref<boolean[]>([]);

const togglePanel = (index: number) => {
  panelStates.value[index] = !panelStates.value[index];
  const panel = panels.value[index] as unknown;
  if (panel) panel.toggle(null);
};

onMounted(async () => {
  getAllFaqOnly(locale.value);
});

watch(locale, (newLang) => {
  getAllFaqOnly(newLang);
});
</script>

<template>
  <div class="mx-auto w-full max-w-[1241px] px-4 py-10 md:pt-20">
    <h3 class="mb-4 text-center !text-[26px] font-extrabold md:!text-[32px]">{{ $t('job_portal.faq.title') }}</h3>
    <p class="text-center text-gray-600">{{ $t('job_portal.faq.description') }}</p>
    <div class="mt-10 flex flex-col gap-6">
      <PPanel
        v-for="(item, index) in faq.slice(0, 5)"
        :key="index"
        ref="panels"
        toggleable
        collapsed
        pt:root:class="!rounded-[10px]"
      >
        <template #header>
          <div class="flex w-full cursor-pointer items-center justify-between" @click="togglePanel(index)">
            <h4 class="!text-base font-semibold md:!text-lg">
              {{ item.question }}
            </h4>
            <i
              :class="[
                'pi transition-transform duration-300',
                panelStates[index] ? 'pi-chevron-up' : 'pi-chevron-down',
              ]"
            ></i>
          </div>
        </template>

        <p class="mt-2">
          {{ item.answer }}
        </p>
      </PPanel>
    </div>
  </div>
</template>

<style scoped></style>
