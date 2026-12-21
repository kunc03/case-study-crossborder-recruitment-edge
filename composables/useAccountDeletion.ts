import type { DeletionStatus } from '~/types/auth';

/**
 * Account deletion (FSD 5-8).
 *
 * All three RPCs take NO user id -- identity comes exclusively from `auth.uid()`
 * on the server, so there is nothing a caller can tamper with. Never add a user
 * id argument here: mobile does not send one either, and the whole security
 * model of this feature rests on identity coming from the JWT alone.
 *
 * Postgres error codes raised by the functions are mapped to i18n keys here, in
 * one place, so the three call sites (delete-account page, recover-account page,
 * profile Danger Zone) all report the same thing.
 */
/** Postgres exception message -> i18n key suffix under `<scope>.errors.*`. */
const ERROR_SUFFIX: Record<string, string> = {
  not_authenticated: 'not_authenticated',
  profile_not_found: 'profile_not_found',
  company_account_requires_manual_deletion: 'company_account',
  not_pending_deletion: 'not_pending',
  recovery_window_expired: 'expired_window',
};

export const useAccountDeletion = () => {
  const supabase = useSupabase();

  const toErrorKey = (message: string | undefined, scope: 'delete_account' | 'recover_account') =>
    `${scope}.errors.${(message && ERROR_SUFFIX[message]) || 'system_error'}`;

  /**
   * Ask for deletion. Idempotent server-side: a repeat call returns the existing
   * schedule rather than extending the window.
   */
  const requestDeletion = async (): Promise<{ scheduledAt: Date | null; errorKey: string | null }> => {
    try {
      const { data, error } = await supabase.rpc('request_account_deletion');

      if (error) {
        console.error('[requestDeletion] RPC error:', error);
        return { scheduledAt: null, errorKey: toErrorKey(error.message, 'delete_account') };
      }

      // The function returns a table, so PostgREST hands back an array.
      const row = (Array.isArray(data) ? data[0] : data) as DeletionStatus | null;
      const scheduled = row?.deletion_scheduled_at;

      if (!scheduled) {
        // Deletion did happen but we have no date to show -- treat as an error
        // rather than rendering a guessed date that can drift from the server's.
        console.error('[requestDeletion] RPC returned no deletion_scheduled_at:', data);
        return { scheduledAt: null, errorKey: 'delete_account.errors.system_error' };
      }

      return { scheduledAt: new Date(scheduled), errorKey: null };
    } catch (err) {
      console.error('[requestDeletion] Unexpected error:', err);
      return { scheduledAt: null, errorKey: 'delete_account.errors.connection_error' };
    }
  };

  /** Cancel a pending deletion. Rejected server-side once the window has elapsed. */
  const cancelDeletion = async (): Promise<{ errorKey: string | null }> => {
    try {
      const { error } = await supabase.rpc('cancel_account_deletion');

      if (error) {
        console.error('[cancelDeletion] RPC error:', error);
        return { errorKey: toErrorKey(error.message, 'recover_account') };
      }

      return { errorKey: null };
    } catch (err) {
      console.error('[cancelDeletion] Unexpected error:', err);
      return { errorKey: 'recover_account.errors.connection_error' };
    }
  };

  /** Read the caller's own deletion state. Returns null when there is no session. */
  const getDeletionStatus = async (): Promise<DeletionStatus | null> => {
    try {
      const { data, error } = await supabase.rpc('get_my_deletion_status');

      if (error) {
        console.error('[getDeletionStatus] RPC error:', error);
        return null;
      }

      const row = (Array.isArray(data) ? data[0] : data) as DeletionStatus | null;
      return row ?? null;
    } catch (err) {
      console.error('[getDeletionStatus] Unexpected error:', err);
      return null;
    }
  };

  return { requestDeletion, cancelDeletion, getDeletionStatus };
};
