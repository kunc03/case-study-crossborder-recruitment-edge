import { FaqService } from '~/services/faq';
import type { FAQ, Category } from '~/types/faq';
import type { SuccessResponseRest } from '~/types/response';

const faqService = new FaqService();

export const useFaqStore = defineStore('faq', () => {
  const faq = ref<FAQ[]>([]);
  const categories = ref<Category[]>([]);
  const selectedCategory = ref<Category | null>(null);
  const loading = reactive({
    faq: false,
  });

  const langMap: Record<string, string> = {
    vi: 'vn',
    zh: 'ch',
    id: 'id',
    ja: 'jp',
  };

  const getAllFaq = async (locale?: string) => {
    loading.faq = true;
    try {
      const dbLang = locale ? langMap[locale] : null;
      const res = (await faqService.getAllCategory(dbLang)) as SuccessResponseRest<Category[]>;

      if (res?.status === 200) {
        categories.value = res?.data.map((i) => ({
          ...i,
          faq: i.faq.map((a: FAQ) => {
            const translation = a.faq_translation?.[0];
            return {
              ...a,
              question: translation?.question || a.question,
              answer: translation?.answer || a.answer,
              isCollapse: true,
            };
          }),
        }));
        if (categories.value.length > 0) {
          selectedCategory.value = categories.value[0];
        }
      }
      loading.faq = false;
    } catch (_error) {
      loading.faq = false;
    }
  };

  const getAllFaqOnly = async (locale?: string) => {
    loading.faq = true;
    try {
      const dbLang = locale ? langMap[locale] : null;
      const res = (await faqService.getAllFaq(dbLang)) as SuccessResponseRest<FAQ[]>;

      if (res?.status === 200) {
        faq.value = res.data.map((item: FAQ) => {
          const translation = item.faq_translation?.[0];
          return {
            ...item,
            question: translation?.question || item.question,
            answer: translation?.answer || item.answer,
          };
        });
      }
      loading.faq = false;
    } catch (_error) {
      loading.faq = false;
    }
  };

  return { faq, categories, selectedCategory, loading, getAllFaq, getAllFaqOnly };
});
