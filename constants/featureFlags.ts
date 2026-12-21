/**
 * Auto-translate a User's portfolio (talent showcase) into the other languages
 * via the `translate-talent-showcase` Edge Function after every save.
 *
 * Disabled: the portfolio should stay in whatever language the User typed it in
 * (English or Japanese), with no AI translation. Kept as a flag rather than
 * removed so it can be re-enabled later if needed.
 */
export const ENABLE_PORTFOLIO_AUTO_TRANSLATE = false;

/**
 * When enabled (true), saving a portfolio will duplicate the inputted values
 * across all supported database languages ('en', 'id', 'vn', 'ch', 'jp')
 * so that the portfolio content is available and identical in every language.
 * When disabled (false), it only saves to the single source_lang.
 */
export const ENABLE_PORTFOLIO_SYNC_ALL_LANGUAGES = true;
