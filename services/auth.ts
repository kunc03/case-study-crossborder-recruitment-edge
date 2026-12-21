import type { SendOTP, VerifyOTP, CompleteProfile, SetSession, RegisterPayload, LoginPayload } from '~/types/auth';

export class AuthService {
  private get supabase() {
    return useSupabase();
  }

  async getProfile() {
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    if (!user?.id) return { data: null };
    return this.supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  }

  getProfileByEmail(email: string) {
    return this.supabase.from('profiles').select('registration_method').eq('email', email).maybeSingle();
  }

  async completeProfile(body: CompleteProfile) {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .upsert(body as unknown as never)
        .select()
        .single();

      if (error) throw error;

      return { data };
    } catch (err) {
      console.error('[authService.completeProfile] Error:', err);
      throw err;
    }
  }

  sendOTP(payload: SendOTP) {
    return this.supabase.auth.signInWithOtp({ email: payload.email });
  }

  login(payload: LoginPayload) {
    return this.supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password!,
    });
  }

  signUp(payload: RegisterPayload) {
    return this.supabase.auth.signUp({
      email: payload.email,
      password: payload.password!,
      options: {
        data: {
          full_name: payload.full_name,
          gender: payload.gender,
          birth_date: payload.birth_date,
          phone: payload.phone,
          registration_method: 'email',
        },
      },
    });
  }

  verifyOTP(payload: VerifyOTP) {
    return this.supabase.auth.verifyOtp({ email: payload.email, token: payload.token, type: 'email' });
  }

  logout() {
    return this.supabase.auth.signOut();
  }

  signInWithGoogle(redirectUrl?: string) {
    return this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
      },
    });
  }

  setSession(payload: SetSession) {
    return this.supabase.auth.setSession({ access_token: payload.access_token, refresh_token: payload.refresh_token });
  }

  async assignUserRole(userId: string, roleName: string = 'user') {
    const { data: existingRole, error: checkError } = await this.supabase
      .from('user_role')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError && checkError.code !== 'PGRST116') {
      throw checkError;
    }

    if (existingRole) {
      return { data: existingRole, alreadyExists: true };
    }

    // Look up role_id from roles table
    const { data: roleData, error: roleError } = await this.supabase
      .from('roles')
      .select('id')
      .eq('name', roleName)
      .single();

    if (roleError) {
      throw new Error(`Failed to find role '${roleName}': ${roleError.message}`);
    }

    const { data, error } = await this.supabase
      .from('user_role')
      .insert({
        user_id: userId,
        role_name: roleName,
        role_id: roleData.id,
      } as unknown as never)
      .select()
      .single();

    if (error) throw error;

    return { data, alreadyExists: false };
  }

  resetPasswordForEmail(email: string, redirectTo: string) {
    return this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
  }

  updatePassword(password: string) {
    return this.supabase.auth.updateUser({ password });
  }
}
