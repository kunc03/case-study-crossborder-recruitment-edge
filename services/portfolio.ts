import { ensureFreshSession, SessionExpiredError } from '~/utils/session';
import type {
  HobbyIcon,
  JapaneseLevel,
  Portfolio,
  PortfolioForm,
  PortfolioHobby,
  PortfolioInputLang,
  PortfolioDbLang,
} from '~/types/portfolio';
import { DEFAULT_PORTFOLIO_LANG, PORTFOLIO_ALL_DB_LANGS } from '~/types/portfolio';
import { ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES } from '~/constants/featureFlags';

const FULL_SELECT =
  '*, translation:talent_showcases_translation(*), hobbies:talent_showcase_hobbies(*, translation:talent_showcase_hobbies_translation(*))';

/** Raw row shapes returned by FULL_SELECT, before mapRow flattens them. */
interface RawTranslationRow {
  lang: string;
  catchphrase?: string | null;
  subheadline?: string | null;
  experience_interest?: string | null;
  strengths?: string | null;
  desired_job_field?: string | null;
  future_goal?: string | null;
  self_pr?: string | null;
}

interface RawHobbyTranslationRow {
  lang: string;
  title?: string | null;
}

interface RawHobbyRow {
  id: string;
  talent_showcase_id: string;
  icon: HobbyIcon;
  photo: string | null;
  sort_order?: number | null;
  translation?: RawHobbyTranslationRow[] | null;
}

interface RawPortfolioRow {
  id: string;
  user_id: string;
  photo: string | null;
  country: string | null;
  age_group: string | null;
  japanese_level: JapaneseLevel | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  source_lang?: string | null;
  translation?: RawTranslationRow[] | null;
  hobbies?: RawHobbyRow[] | null;
}

interface IdRow {
  id: string;
}

function mapLangToDb(lang?: string): PortfolioDbLang {
  if (!lang) return 'en';
  const map: Record<string, PortfolioDbLang> = {
    en: 'en',
    id: 'id',
    vi: 'vn',
    vn: 'vn',
    zh: 'ch',
    ch: 'ch',
    ja: 'jp',
    jp: 'jp',
    'zh-CN': 'ch',
    'zh-TW': 'ch',
  };
  return map[lang] || 'en';
}

/**
 * The real talent_showcases table has no `catchphrase` of its own — it,
 * and the additional profile-text fields, live in
 * talent_showcases_translation, one row per language.
 */
function mapRow(raw: RawPortfolioRow, requestedLang?: string): Portfolio {
  const sourceLang = (raw.source_lang as PortfolioInputLang) || DEFAULT_PORTFOLIO_LANG;
  const translations: RawTranslationRow[] = Array.isArray(raw.translation) ? raw.translation : [];

  let t: Partial<RawTranslationRow> = {};
  if (ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES) {
    const targetDbLang = requestedLang ? mapLangToDb(requestedLang) : undefined;
    if (targetDbLang) {
      t = translations.find((row) => row.lang?.toLowerCase() === targetDbLang.toLowerCase()) || {};
    }
    if (!t.catchphrase && !t.self_pr && !t.subheadline) {
      t = translations.find((row) => row.lang === sourceLang) || translations[0] || {};
    }
  } else {
    t = translations.find((row) => row.lang === sourceLang) || {};
  }

  const hobbies: PortfolioHobby[] = Array.isArray(raw.hobbies)
    ? raw.hobbies
        .slice()
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((h) => {
          const hobbyTranslations: RawHobbyTranslationRow[] = Array.isArray(h.translation) ? h.translation : [];
          let ht: Partial<RawHobbyTranslationRow> = {};
          if (ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES) {
            const targetDbLang = requestedLang ? mapLangToDb(requestedLang) : undefined;
            if (targetDbLang) {
              ht = hobbyTranslations.find((row) => row.lang?.toLowerCase() === targetDbLang.toLowerCase()) || {};
            }
            if (!ht.title) {
              ht = hobbyTranslations.find((row) => row.lang === sourceLang) || hobbyTranslations[0] || {};
            }
          } else {
            ht = hobbyTranslations.find((row) => row.lang === sourceLang) || {};
          }
          return {
            id: h.id,
            talent_showcase_id: h.talent_showcase_id,
            icon: h.icon,
            title: ht.title || '',
            photo: h.photo,
          };
        })
    : [];

  return {
    id: raw.id,
    user_id: raw.user_id,
    photo: raw.photo,
    country: raw.country,
    age_group: raw.age_group,
    japanese_level: raw.japanese_level,
    is_published: raw.is_published,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    source_lang: sourceLang,
    catchphrase: t.catchphrase ?? null,
    subheadline: t.subheadline ?? null,
    experience_interest: t.experience_interest ?? null,
    strengths: t.strengths ?? null,
    desired_job_field: t.desired_job_field ?? null,
    future_goal: t.future_goal ?? null,
    self_pr: t.self_pr ?? null,
    hobbies,
  };
}

/**
 * PortfolioService
 *
 * SDM/Portofolio self-service for the logged-in User: one record per
 * user (enforced by a partial unique index + RLS on `talent_showcases` in
 * kb-be), created and edited here only while still unpublished
 * (is_published = false). Once Admin publishes it (kb-admin), RLS blocks
 * any further write from this service until Admin unpublishes it again.
 */
export class PortfolioService {
  private get supabase() {
    return useSupabase();
  }

  /**
   * The id RLS actually checks (`auth.uid()`), from a session whose access
   * token is freshly regenerated if needed (see utils/session.ts) — never
   * from the `user` cookie, which can outlive the Supabase session.
   */
  private async requireSessionUserId(expectedUserId: string): Promise<string> {
    const session = await ensureFreshSession();
    if (!session?.user?.id || session.user.id !== expectedUserId) {
      let message: string | undefined;
      try {
        // eslint-disable-next-line no-unused-vars
        message = (useNuxtApp().$i18n as { t: (key: string) => string }).t('portfolio.session_expired');
      } catch {
        /* SessionExpiredError has an English default */
      }
      throw new SessionExpiredError(message);
    }
    return session.user.id;
  }

  /** The current user's own SDM/Portofolio, or null if they haven't created one yet. */
  async getMine(userId: string, requestedLang?: string): Promise<Portfolio | null> {
    const { data, error } = await this.supabase
      .from('talent_showcases')
      .select(FULL_SELECT)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return mapRow(data as RawPortfolioRow, requestedLang);
  }

  /**
   * Create the user's one-and-only SDM/Portofolio. Always starts unpublished.
   */
  async create(userId: string, payload: PortfolioForm, requestedLang?: string): Promise<Portfolio> {
    const lang: PortfolioInputLang = payload.source_lang || DEFAULT_PORTFOLIO_LANG;
    const sessionUserId = await this.requireSessionUserId(userId);
    const { data, error } = await this.supabase
      .from('talent_showcases')
      .insert({
        user_id: sessionUserId,
        photo: payload.photo || null,
        country: payload.country || null,
        age_group: payload.age_group || null,
        japanese_level: payload.japanese_level || null,
        is_published: false,
        source_lang: lang,
      })
      .select()
      .single();

    if (error) throw error;

    const talentId = (data as IdRow).id;
    const targetLangs: string[] = ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES ? [...PORTFOLIO_ALL_DB_LANGS] : [lang];

    await this.upsertTranslations(talentId, payload, targetLangs);
    if (payload.hobbies?.length) await this.replaceHobbies(talentId, payload.hobbies, targetLangs);

    const mine = await this.getMine(userId, requestedLang);
    if (!mine) throw new Error('Failed to load the portfolio that was just created');
    return mine;
  }

  /**
   * Update the user's own SDM/Portofolio.
   */
  async update(
    id: string,
    userId: string,
    payload: PortfolioForm,
    lang: PortfolioInputLang,
    requestedLang?: string,
  ): Promise<Portfolio> {
    await this.requireSessionUserId(userId);
    const { error } = await this.supabase
      .from('talent_showcases')
      .update({
        photo: payload.photo || null,
        country: payload.country || null,
        age_group: payload.age_group || null,
        japanese_level: payload.japanese_level || null,
      })
      .eq('id', id);

    if (error) throw error;

    const targetLangs: string[] = ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES ? [...PORTFOLIO_ALL_DB_LANGS] : [lang];

    await this.upsertTranslations(id, payload, targetLangs);
    await this.replaceHobbies(id, payload.hobbies || [], targetLangs);

    const mine = await this.getMine(userId, requestedLang);
    if (!mine) throw new Error('Failed to reload the portfolio after saving');
    return mine;
  }

  /**
   * Insert/update talent_showcases_translation rows.
   * When ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES is enabled, all languages in targetLangs
   * receive the exact same values.
   */
  private async upsertTranslations(talentShowcaseId: string, payload: PortfolioForm, langs: string[]) {
    const rows = langs.map((lang) => ({
      talent_showcase_id: talentShowcaseId,
      lang,
      catchphrase: payload.catchphrase || null,
      subheadline: payload.subheadline || null,
      experience_interest: payload.experience_interest || null,
      strengths: payload.strengths || null,
      desired_job_field: payload.desired_job_field || null,
      future_goal: payload.future_goal || null,
      self_pr: payload.self_pr || null,
    }));

    const { error } = await this.supabase
      .from('talent_showcases_translation')
      .upsert(rows, { onConflict: 'talent_showcase_id,lang' });
    if (error) throw error;
  }

  private async replaceHobbies(talentShowcaseId: string, hobbies: PortfolioHobby[], langs: string[]) {
    const { data: existing, error: existingError } = await this.supabase
      .from('talent_showcase_hobbies')
      .select('id')
      .eq('talent_showcase_id', talentShowcaseId);
    if (existingError) throw existingError;

    const existingIds: string[] = ((existing || []) as IdRow[]).map((h) => h.id);
    const keepIds = new Set(hobbies.filter((h) => h.id).map((h) => h.id));
    const toDeleteIds = existingIds.filter((id) => !keepIds.has(id));
    const toUpdate = hobbies.filter((h) => h.id);
    const toInsert = hobbies.filter((h) => !h.id);

    if (toDeleteIds.length) {
      const { error } = await this.supabase.from('talent_showcase_hobbies').delete().in('id', toDeleteIds);
      if (error) throw error;
    }

    for (let i = 0; i < toUpdate.length; i++) {
      const hobby = toUpdate[i];
      const { error } = await this.supabase
        .from('talent_showcase_hobbies')
        .update({ icon: hobby.icon, photo: hobby.photo, sort_order: i })
        .eq('id', hobby.id);
      if (error) throw error;

      const titleRows = langs.map((lang) => ({
        hobby_id: hobby.id,
        lang,
        title: hobby.title || null,
      }));
      const { error: titleError } = await this.supabase
        .from('talent_showcase_hobbies_translation')
        .upsert(titleRows, { onConflict: 'hobby_id,lang' });
      if (titleError) throw titleError;
    }

    if (toInsert.length) {
      const { data: inserted, error } = await this.supabase
        .from('talent_showcase_hobbies')
        .insert(
          toInsert.map((hobby, i) => ({
            talent_showcase_id: talentShowcaseId,
            icon: hobby.icon,
            photo: hobby.photo,
            sort_order: toUpdate.length + i,
          })),
        )
        .select('id');
      if (error) throw error;

      const titleRows: Array<{ hobby_id: string; lang: string; title: string | null }> = [];
      const insertedRows = (inserted || []) as IdRow[];
      for (let i = 0; i < insertedRows.length; i++) {
        const hobbyId = insertedRows[i].id;
        const title = toInsert[i]?.title || null;
        for (const lang of langs) {
          titleRows.push({
            hobby_id: hobbyId,
            lang,
            title,
          });
        }
      }
      if (titleRows.length) {
        const { error: titleError } = await this.supabase.from('talent_showcase_hobbies_translation').insert(titleRows);
        if (titleError) throw titleError;
      }
    }
  }

  /**
   * Fire-and-forget: fills in the other TALENT_SHOWCASE_LANGS translations
   * via AI translate-talent-showcase Edge Function (if enabled).
   */
  generateTranslations(talentShowcaseId: string, sourceLanguage: PortfolioInputLang): void {
    this.supabase.functions
      .invoke('translate-talent-showcase', {
        body: { talentShowcaseId, sourceLanguage, forceRetranslate: true },
      })
      .then(({ error }: { error: unknown }) => {
        if (error) console.error('translate-talent-showcase failed:', error);
      })
      .catch((error: unknown) => {
        console.error('translate-talent-showcase failed:', error);
      });
  }

  async uploadPhoto(file: File, folder: 'profile' | 'hobby' = 'profile'): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `talent-showcase/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

    const { data, error } = await this.supabase.storage.from('Uploads').upload(fileName, file, { upsert: true });

    if (error) throw error;
    return data?.path || '';
  }
}
