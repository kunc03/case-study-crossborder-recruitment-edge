/**
 * Restores a Supabase session handed off in the URL fragment.
 *
 * The mobile app redirects into the website with the live session attached:
 *   https://kakehashi-bridge.example/delete-account#access_token=<enc>&refresh_token=<enc>
 *
 * Tokens travel in the FRAGMENT deliberately -- a fragment is never sent to the
 * origin server, so they stay out of access logs, proxy logs and Referer
 * headers. They must therefore be read client-side.
 *
 * NOT from window.location.hash, though: the hash is already gone by the time
 * this runs, cleared during the router's initial resolve. It is captured before
 * that by plugins/handoff-fragment.client.ts -- see utils/handoffFragment.ts.
 *
 * Deliberately calls `supabase.auth.setSession()` directly rather than
 * `authStore.setSession()`: the store action also inserts a profiles row,
 * assigns a role, and then NAVIGATES -- all fatal for a WebView handoff page.
 * The direct call still trips the store's `onAuthStateChange` listener, which
 * populates the token cookie and user, and does not redirect.
 */
export type HandoffResult =
  | { status: 'restored' }
  | { status: 'existing' }
  | { status: 'expired' }
  | { status: 'anonymous' };

export const useHandoffSession = () => {
  const supabase = useSupabase();

  const restore = async (): Promise<HandoffResult> => {
    // window.location.hash is only a fallback -- see the note above.
    const hash = readHandoffFragment() || window.location.hash;

    if (hash) {
      // The capture plugin already scrubbed the URL; this only bites on the
      // fallback path. Either way it happens BEFORE awaiting anything that can
      // throw, so the tokens never linger in the URL bar or session history.
      scrubUrlFragment();

      // URLSearchParams decodes the percent-encoding mobile applies.
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');

      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error || !data.session) {
          // Tokens went stale between the mobile redirect and this page load.
          // A failed restore is NOT authorization -- the caller must surface an
          // error and never fall through to a destructive confirmation.
          console.error('[useHandoffSession] setSession failed:', error);
          return { status: 'expired' };
        }

        return { status: 'restored' };
      }
    }

    // No usable handoff -- fall back to a session already in this browser,
    // which is the normal path when a web user reaches the page from Profile.
    const { data } = await supabase.auth.getSession();
    return data.session ? { status: 'existing' } : { status: 'anonymous' };
  };

  return { restore };
};
