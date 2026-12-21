import type { ProfileForm } from './profile';

export enum PAGE {
  LOGIN = 'login',
  REGISTER = 'register',
  OTP = 'otp',
  COMPLETE_PROFILE = 'complete-profile',
  FORGOT_PASSWORD = 'forgot-password',
  UPDATE_PASSWORD = 'update-password',
}

export interface SendOTP {
  email: string;
}

export interface VerifyOTP extends SendOTP {
  token: string;
}

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface RegisterPayload {
  full_name: string;
  gender: string;
  birth_date: string;
  phone: string;
  email: string;
  password?: string;
}

export interface CompleteProfile {
  id?: string;
  full_name: string | null;
  gender: string | null;
  birth_date: string | null;
  phone?: string | null;
  email?: string | null;
  registration_method?: 'email' | 'google' | null;
  picture?: string | null;
}

export interface Profile
  extends Omit<CompleteProfile, 'birth_date' | 'full_name' | 'gender' | 'picture' | 'email' | 'phone'>,
    ProfileForm {
  id: string;
}

/**
 * Account deletion state.
 *
 * Read ONLY via `get_my_deletion_status()`. The backend keeps this in its own
 * `account_deletion_requests` table, which is unreachable over PostgREST (RLS on,
 * zero policies), so it is deliberately NOT a field on `Profile` -- a profiles
 * row will never carry it.
 *
 * `status` is derived server-side: no request -> active; scheduled in the future
 * -> pending_deletion; scheduled in the past -> awaiting_purge (past the
 * recovery window, awaiting the purge job).
 */
export type DeletionState = 'active' | 'pending_deletion' | 'awaiting_purge';

export interface DeletionStatus {
  deletion_requested_at: string | null;
  deletion_scheduled_at: string | null;
  status: DeletionState;
  days_remaining: number | null;
}

export interface SetSession {
  access_token: string;
  refresh_token: string;
}

export interface PermissionRecord {
  name: string;
}

export interface RolePermissionRecord {
  permissions: PermissionRecord | null;
}

export interface RoleRecord {
  role_permissions: RolePermissionRecord[];
}

export interface UserRoleRecord {
  role_name: string;
  roles: RoleRecord | null;
}
