<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { useFaqStore } from '~/stores/faq';

const landingPageStore = useLandingPageStore();
const settings = computed(() => landingPageStore.landingPage);

interface PanelComponent {
  toggle: (event: Event | null) => void;
}

const faqStore = useFaqStore();
const { faq } = storeToRefs(faqStore);

const panels = ref<PanelComponent[]>([]);
const panelStates = ref<boolean[]>([]);

const togglePanel = (index: number) => {
  panelStates.value[index] = !panelStates.value[index];
  const panel = panels.value[index];
  if (panel) panel.toggle(null);
};

onMounted(async () => {});
</script>

<template>
  <div class="mx-auto w-full max-w-[1241px] px-4 py-10 md:pt-20">
    <div class="mb-4 text-center text-[26px] font-extrabold md:text-[32px]" v-html="settings?.faq_title"></div>
    <div class="mx-auto mb-8 text-center md:text-lg" v-html="settings?.faq_subtitle"></div>
    <div class="mt-10 flex flex-col gap-6">
      <PPanel
        v-for="(item, index) in faq"
        :key="index"
        ref="panels"
        toggleable
        collapsed
        pt:root:class="!rounded-[10px]"
      >
        <template #header>
          <div class="flex w-full cursor-pointer items-center justify-between" @click="togglePanel(index)">
            <h4 class="wysiwyg-content !text-base font-semibold md:!text-lg" v-html="item.question"></h4>
            <i
              :class="[
                'pi transition-transform duration-300',
                panelStates[index] ? 'pi-chevron-up' : 'pi-chevron-down',
              ]"
            ></i>
          </div>
        </template>

        <div class="wysiwyg-content mt-2" v-html="item.answer"></div>
      </PPanel>
    </div>
  </div>
</template>
