import { PortfolioService } from '~/services/portfolio';
import type { Portfolio, PortfolioForm } from '~/types/portfolio';
import { DEFAULT_PORTFOLIO_LANG } from '~/types/portfolio';
import { ENABLE_PORTFOLIO_AUTO_TRANSLATE } from '~/constants/featureFlags';
import { PAGE } from '~/types/auth';
import { SessionExpiredError } from '~/utils/session';

const portfolioService = new PortfolioService();

export const usePortfolioStore = defineStore('portfolio', () => {
  const mine = ref<Portfolio | null>(null);
  const fetched = ref(false);

  const loading = reactive({
    fetch: false,
    save: false,
  });

  const toast = useToast();
  const { locale } = useI18n();

  /** Whether the logged-in user can still edit their SDM (no record yet, or still unpublished). */
  const canEdit = computed(() => !mine.value || !mine.value.is_published);

  const fetchMine = async (userId: string, force = false) => {
    if (loading.fetch) return;
    if (fetched.value && !force) return;
    loading.fetch = true;
    try {
      mine.value = await portfolioService.getMine(userId, locale.value);
      fetched.value = true;
    } catch (error: unknown) {
      showErrorMessage(error);
    } finally {
      loading.fetch = false;
    }
  };

  const save = async (userId: string, body: PortfolioForm) => {
    loading.save = true;
    try {
      // The record's source_lang is fixed at creation and never changes on edit —
      // `mine.value.source_lang` (the existing record's language) wins over
      // whatever `body.source_lang` the form happens to carry.
      const lang = mine.value ? mine.value.source_lang : body.source_lang || DEFAULT_PORTFOLIO_LANG;
      if (mine.value) {
        mine.value = await portfolioService.update(mine.value.id, userId, body, lang, locale.value);
      } else {
        mine.value = await portfolioService.create(userId, body, locale.value);
      }
      toast.add({ severity: 'success', summary: 'Success', detail: 'Portofolio saved', life: 3000 });
      // Fire-and-forget: Save finishes now: the other languages fill in a moment later.
      // Disabled for now — the portfolio is kept exactly in the language the User wrote it in
      // (see ENABLE_PORTFOLIO_AUTO_TRANSLATE). Flip the flag to true to turn auto-translate back on.
      if (ENABLE_PORTFOLIO_AUTO_TRANSLATE) {
        portfolioService.generateTranslations(mine.value.id, lang);
      }
      return mine.value;
    } catch (error: unknown) {
      if (error instanceof SessionExpiredError) {
        // Nothing left to refresh the token from: ask the user to log in again.
        // The form stays mounted (desktop login is a modal), so after logging
        // in they can just press Save again without losing what they typed.
        toast.add({ severity: 'warn', summary: 'Warning', detail: error.message, life: 5000 });
        useAuthStore().showModal(PAGE.LOGIN);
        return null;
      }
      showErrorMessage(error);
      return null;
    } finally {
      loading.save = false;
    }
  };

  const showErrorMessage = (error: unknown) => {
    const message = (error as { message?: string })?.message || 'Something went wrong. Please try again.';
    console.error(error);
    toast.add({ severity: 'error', summary: 'Error Message', detail: message, life: 3000 });
  };

  return {
    mine,
    loading,
    canEdit,
    fetchMine,
    save,
  };
});
