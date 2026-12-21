import type { Session } from '@supabase/supabase-js';

/** Thrown when there is no Supabase session left to write with (the user must log in again). */
export class SessionExpiredError extends Error {
  constructor(message = 'Your session has expired. Please log in again.') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

/** Refresh a little before the access token actually expires, so a slow request doesn't race the expiry. */
const REFRESH_MARGIN_SECONDS = 60;

/**
 * Returns a Supabase session that is valid right now, regenerating the
 * access token from the refresh token when it has expired (or is about to).
 *
 * Call this before any write that RLS checks against `auth.uid()`. Without
 * it, a stale token — or a page that still *looks* logged in from the `user`
 * cookie after the Supabase session is gone — sends the request as `anon`
 * and RLS rejects it ("new row violates row-level security policy").
 *
 * Returns null only when there is nothing to refresh from (no stored
 * session, or the refresh token itself is expired/revoked) — then the user
 * really has to log in again.
 */
export const ensureFreshSession = async (): Promise<Session | null> => {
  const supabase = useSupabase();

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;

  const now = Math.floor(Date.now() / 1000);
  if ((session.expires_at ?? 0) - now > REFRESH_MARGIN_SECONDS) return session;

  const { data, error } = await supabase.auth.refreshSession();
  if (error || !data.session) return null;
  return data.session;
};
