import type {
  ProgramStat,
  LandingPageSettings,
  SimpleStep,
  WhyJapanItem,
  SocialMediaResponse,
  SocialMediaUI,
  Guide,
  LandingPageTranslation,
  ProgramStatTranslation,
  SimpleStepTranslation,
  WhyJapanTranslation,
  GuideTranslation,
  LandingWhyKakehashiItem,
} from '~/types/landingPage';
import { LandingPageService } from './../services/landingPage';
import type { SuccessResponseRest } from '~/types/response';
const landingPageService = new LandingPageService();

const SOCIAL_MEDIA_META = {
  facebook: {
    name: 'Facebook',
    icon: '/svg/facebook.svg',
  },
  instagram: {
    name: 'Instagram',
    icon: '/svg/instagram.svg',
  },
  x: {
    name: 'Twitter',
    icon: '/svg/x.svg',
  },
  youtube: {
    name: 'YouTube',
    icon: '/svg/youtube-white.svg',
  },
  linkedin: {
    name: 'LinkedIn',
    icon: '/svg/linkedin.svg',
  },
} as const;

export const useLandingPageStore = defineStore('landingPage', () => {
  const landingPage = ref<LandingPageSettings>();
  const programStat = ref<ProgramStat[]>();
  const simpleSteps = ref<SimpleStep[]>();
  const whyJapan = ref<WhyJapanItem[]>([]);
  const landingWhyKakehashi = ref<LandingWhyKakehashiItem[]>([]);
  const socialMedia = ref<SocialMediaUI[]>([]);
  const loading = ref(false);
  const guides = ref<Guide[]>([]);

  const getLandingPage = async (locale?: string) => {
    loading.value = true;

    try {
      const res = (await landingPageService.getLandingPage()) as SuccessResponseRest<LandingPageSettings>;

      if (res.status === 200) {
        let landingData = res.data;

        // Map i18n locale to DB lang code
        const langMap: Record<string, string> = {
          vi: 'vn',
          zh: 'ch',
          id: 'id',
          ja: 'jp',
        };

        const dbLang = locale ? langMap[locale] : null;

        if (dbLang) {
          const transRes = await landingPageService.getLandingPageTranslation(dbLang);
          const transData = transRes.data as unknown as LandingPageTranslation;
          if (transData) {
            // Override fields with translation
            landingData = {
              ...landingData,
              banner_title: transData.banner_title || landingData.banner_title,
              banner_subtitle: transData.banner_subtitle || landingData.banner_subtitle,
              tagline_title: transData.tagline_title || landingData.tagline_title,
              quotes: transData.quotes || landingData.quotes,
              address: transData.address || landingData.address,
              apply_title: transData.apply_title || landingData.apply_title,
              apply_subtitle: transData.apply_subtitle || landingData.apply_subtitle,
            };
          }
        }

        landingPage.value = landingData;
        console.log(landingPage.value.header_logo);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const getProgramStats = async (locale?: string) => {
    loading.value = true;
    try {
      // Map i18n locale to DB lang code
      const langMap: Record<string, string> = {
        vi: 'vn',
        zh: 'ch',
        id: 'id',
        ja: 'jp',
      };

      const dbLang = locale ? langMap[locale] : null;

      const res = (await landingPageService.getProgramStats(dbLang)) as SuccessResponseRest<ProgramStat[]>;
      if (res.status === 200) {
        programStat.value = res.data.map((item) => {
          const translation = item.program_stats_translation?.[0];
          return {
            ...item,
            name: translation?.name || item.name,
            amount: translation?.amount || item.amount,
          } as ProgramStat;
        });
      }
      loading.value = false;
    } catch (error) {
      console.log(error);
    }
  };

  const getSimpleSteps = async (locale?: string) => {
    loading.value = true;
    try {
      // Map i18n locale to DB lang code
      const langMap: Record<string, string> = {
        vi: 'vn',
        zh: 'ch',
        id: 'id',
        ja: 'jp',
      };

      const dbLang = locale ? langMap[locale] : null;

      const res = (await landingPageService.getSimpleSteps(dbLang)) as SuccessResponseRest<SimpleStep[]>;
      if (res.status === 200) {
        simpleSteps.value = res.data.map((step) => {
          const stepTrans = step.steps_translation?.[0];
          return {
            ...step,
            title: stepTrans?.title || step.title,
            content: stepTrans?.content || step.content,
            step_guides: step.step_guides?.map((sg) => {
              const guideTrans = sg.guides?.guides_translation?.[0];
              return {
                ...sg,
                guides: {
                  ...sg.guides,
                  title: guideTrans?.title || sg.guides?.title,
                  content: guideTrans?.content || sg.guides?.content,
                },
              };
            }),
          } as SimpleStep;
        });
      }
      loading.value = false;
    } catch (error) {
      console.log(error);
    }
  };

  const getWhyJapan = async (locale?: string) => {
    loading.value = true;
    try {
      // Map i18n locale to DB lang code
      const langMap: Record<string, string> = {
        vi: 'vn',
        zh: 'ch',
        id: 'id',
        ja: 'jp',
      };

      const dbLang = locale ? langMap[locale] : null;

      const res = (await landingPageService.getWhyJapan(dbLang)) as SuccessResponseRest<WhyJapanItem[]>;
      if (res.status === 200) {
        whyJapan.value = res.data.map((item) => {
          const translation = item.whyjapan_translation?.[0];
          return {
            ...item,
            title: translation?.title || item.title,
            content: translation?.content || item.content,
          } as WhyJapanItem;
        });
      }
      loading.value = false;
    } catch (error) {
      console.log(error);
    }
  };

  const getSocialMedia = async () => {
    loading.value = true;
    try {
      const res = await landingPageService.getSocialMedia();

      if (res?.status === 200 && res.data) {
        const data = res.data as SocialMediaResponse;

        socialMedia.value = Object.entries(SOCIAL_MEDIA_META)
          .filter(([key]) => data[key as keyof SocialMediaResponse])
          .map(([key, meta]) => ({
            key,
            name: meta.name,
            icon: meta.icon,
            url: data[key as keyof SocialMediaResponse] as string,
          }));
      } else {
        socialMedia.value = [];
      }
    } catch (error) {
      console.error(error);
      socialMedia.value = [];
    } finally {
      loading.value = false;
    }
  };

  const getGuides = async (locale?: string) => {
    loading.value = true;
    try {
      // Map i18n locale to DB lang code
      const langMap: Record<string, string> = {
        vi: 'vn',
        zh: 'ch',
        id: 'id',
        ja: 'jp',
      };

      const dbLang = locale ? langMap[locale] : null;

      const res = (await landingPageService.getGuides(dbLang)) as SuccessResponseRest<Guide[]>;
      if (res.status === 200) {
        guides.value = res.data.map((item) => {
          const translation = item.guides_translation?.[0];
          return {
            ...item,
            title: translation?.title || item.title,
            content: translation?.content || item.content,
          } as Guide;
        });
      }
    } catch (error) {
      console.log(error);
    } finally {
      loading.value = false;
    }
  };

  const getLandingWhyKakehashi = async (locale?: string) => {
    loading.value = true;
    try {
      const langMap: Record<string, string> = {
        vi: 'vn',
        zh: 'ch',
        id: 'id',
        ja: 'jp',
      };
      const dbLang = locale ? langMap[locale] : null;

      const res = (await landingPageService.getLandingWhyKakehashi(dbLang)) as SuccessResponseRest<LandingWhyKakehashiItem[]>;
      if (res.status === 200 && Array.isArray(res.data)) {
        landingWhyKakehashi.value = res.data.map((item) => {
          const translation = item.landing_why_kakehashi_translation?.[0];
          return {
            ...item,
            title: translation?.title || item.title,
            description: translation?.description || item.description,
          };
        });
      }
    } catch (error) {
      console.error('Failed to fetch landing why kakehashi:', error);
    } finally {
      loading.value = false;
    }
  };

  return {
    programStat,
    landingPage,
    simpleSteps,
    whyJapan,
    landingWhyKakehashi,
    socialMedia,
    loading,
    guides,
    getLandingPage,
    getProgramStats,
    getSimpleSteps,
    getWhyJapan,
    getLandingWhyKakehashi,
    getSocialMedia,
    getGuides,
  };
});
