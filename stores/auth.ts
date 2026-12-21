import { defineStore } from 'pinia';
import {
  PAGE,
  type CompleteProfile,
  type SendOTP,
  type SetSession,
  type VerifyOTP,
  type RegisterPayload,
  type LoginPayload,
  type Profile,
  type UserRoleRecord,
  type RolePermissionRecord,
} from '~/types/auth';
import { AuthService } from '~/services/auth';

const authService = new AuthService();

export const useAuthStore = defineStore('auth', () => {
  // Use Nuxt app instance for i18n access outside Vue setup context
  const { $i18n } = useNuxtApp();
  const modalAuth = ref(false);
  const page = ref(PAGE.LOGIN);
  const showDropdown = ref(false);
  const toast = useToast();
  const cookieOptions = {
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };
  const token = useCookie('token', cookieOptions);
  const userCookie = useCookie<Profile | null>('user', cookieOptions);
  const user = ref<Profile | null>(userCookie.value || null);
  const error = reactive({
    login: '',
    otp: '',
    register: '',
    completeProfile: '',
    resetPassword: '',
    updatePassword: '',
  });
  const failedAttempts = ref(0);
  const captchaRequired = ref(false);
  const userRole = ref<string | null>(null);
  const userPermissions = ref<string[]>([]);
  if (import.meta.client) {
    userRole.value = localStorage.getItem('user-role');
    const storedPerms = localStorage.getItem('user-permissions');
    if (storedPerms) {
      try {
        userPermissions.value = JSON.parse(storedPerms);
      } catch (e) {
        console.error('Failed to parse user permissions:', e);
      }
    }
  }
  const loading = reactive({
    login: false,
    otp: false,
    completeProfile: false,
    logout: false,
    resetPassword: false,
    updatePassword: false,
    getProfile: false,
  });
  const confirmLogout = ref(false);

  const viewportWidth = ref<number>(1024);
  if (import.meta.client) {
    viewportWidth.value = window.innerWidth;
    window.addEventListener('resize', () => {
      viewportWidth.value = window.innerWidth;
    });

    // Handle session persistence and refresh sync
    const supabase = useSupabase();
    // NOT an async callback, and nothing supabase-related is awaited directly in
    // it. supabase-js invokes this from INSIDE its auth lock, and getProfile()
    // reaches supabase again (authService.getProfile -> auth.getUser), which
    // wants the same lock. Awaiting that here deadlocks the setSession() /
    // signIn() that raised the event: it waits on this callback, this callback
    // waits on the lock it holds, and the caller hangs forever. Most flows dodge
    // it because `user` is already populated, but the mobile fragment handoff on
    // /delete-account has no user yet and hung on 'loading' until this was fixed.
    // setTimeout defers to the next macrotask, by which point the lock is free.
    supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        if (token.value !== session.access_token) {
          token.value = session.access_token;
        }
        if (!user.value) {
          setTimeout(async () => {
            // Re-check: a concurrent hydration may have landed while we waited.
            if (user.value) return;

            const profile = await getProfile();
            // For users without a profiles row (e.g. company role),
            // set a minimal user to prevent repeated getProfile calls
            if (!profile && session.user) {
              setUser({
                id: session.user.id,
                full_name: session.user.user_metadata?.full_name || null,
                gender: null,
                birth_date: null,
                phone: null,
                email: session.user.email || null,
                registration_method: 'email',
              } as unknown as Profile);
            }
          }, 0);
        }
      } else if (event === 'SIGNED_OUT') {
        token.value = null;
        user.value = null;
        userRole.value = null;
        localStorage.clear();
      }
    });

    // Check for existing session on client init if cookie is missing but session might exist in localStorage
    // getSession() also regenerates an expired access token from the stored
    // refresh token, so a null session here means there is truly nothing left.
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session && (token.value || user.value)) {
        // The `token`/`user` cookies (7 days) outlived the Supabase session:
        // the page would look logged in while every request goes out as
        // `anon`, and RLS-protected writes fail. Drop the stale state so the
        // UI matches reality, then re-run route middleware so protected
        // pages (e.g. /portfolio) redirect instead of showing a broken form.
        token.value = null;
        user.value = null;
        userRole.value = null;
        // `force` is required: vue-router skips guards on a same-route push.
        const route = useRoute();
        await navigateTo({ path: route.path, query: route.query, hash: route.hash, force: true }, { replace: true });
        return;
      }
      if (session && !token.value) {
        token.value = session.access_token;
        const profile = await getProfile();
        if (!profile && session.user) {
          setUser({
            id: session.user.id,
            full_name: session.user.user_metadata?.full_name || null,
            gender: null,
            birth_date: null,
            phone: null,
            email: session.user.email || null,
            registration_method: 'email',
          } as unknown as Profile);
        }
      }
    });
  }

  const isAuthenticated = computed(() => token.value && user.value);

  const redirects = {
    [PAGE.LOGIN]: '/login',
    [PAGE.REGISTER]: '/register',
    [PAGE.OTP]: '/verification',
    [PAGE.COMPLETE_PROFILE]: '/profile/complete',
    [PAGE.FORGOT_PASSWORD]: '/forgot-password',
    [PAGE.UPDATE_PASSWORD]: '/update-password',
  };

  watch(
    user,
    (val) => {
      userCookie.value = val;
    },
    { deep: true },
  );

  const setToken = (data: string) => {
    token.value = data;
  };

  const setUser = (data: Profile | null) => {
    user.value = data;
    localStorage.setItem('user', JSON.stringify(data));
  };

  const setPage = (data: PAGE) => {
    page.value = data;
    localStorage.setItem('modal-auth-page', data);
    resetError();
  };

  const resetError = () => {
    error.login = '';
    error.otp = '';
    error.register = '';
    error.completeProfile = '';
    error.resetPassword = '';
    error.updatePassword = '';
  };

  const showModal = (data: PAGE) => {
    const currentWidth = import.meta.client ? window.innerWidth : viewportWidth.value;
    if (currentWidth < 1024) {
      navigateTo(redirects[data]);
    } else {
      modalAuth.value = true;
      setPage(data);
    }
  };

  const hideModal = () => {
    modalAuth.value = false;
  };

  const redirectPage = async (target: PAGE) => {
    const currentWidth = import.meta.client ? window.innerWidth : viewportWidth.value;
    if (currentWidth >= 1024) {
      setPage(target);
    } else {
      await navigateTo(redirects[target]);
    }
  };

  const handleApplyNow = async () => {
    if (!isAuthenticated.value) {
      // On mobile, navigate to register page instead of showing modal
      if (viewportWidth.value < 1024) {
        await navigateTo('/register');
      } else {
        showModal(PAGE.REGISTER);
      }
      showDropdown.value = false;
    } else {
      alert('applying job under development');
    }
  };

  const sendOtp = async (body: SendOTP) => {
    loading.login = true;
    resetError();

    try {
      await authService.sendOTP(body);

      toast.add({ severity: 'success', summary: 'Successed', detail: 'Send OTP successfully', life: 3000 });

      localStorage.setItem('verify-otp-email', body.email);
      redirectPage(PAGE.OTP);
      loading.login = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.message, life: 3000 });
      } else {
        toast.add({ severity: 'error', summary: 'Error', detail: 'An unknown error occurred', life: 3000 });
      }
      loading.login = false;
    }
  };

  const login = async (body: LoginPayload) => {
    loading.login = true;
    resetError();

    try {
      const { data, error } = await authService.login(body);

      if (error) {
        // If login fails because email is not confirmed, resend OTP and redirect to verification
        if (error.message?.toLowerCase().includes('email not confirmed')) {
          toast.add({
            severity: 'warn',
            summary: 'Verification Required',
            detail: 'Your email is not verified yet. Sending a new verification code...',
            life: 5000,
          });

          // Resend OTP to the user's email and redirect to verification page
          localStorage.setItem('verify-otp-email', body.email);
          await authService.sendOTP({ email: body.email });
          loading.login = false;
          redirectPage(PAGE.OTP);
          return;
        }

        // If login fails, check if the user is registered via Google
        const { data: profile } = await authService.getProfileByEmail(body.email);
        const profileData = profile as { registration_method: string | null } | null;

        if (profileData?.registration_method === 'google') {
          toast.add({
            severity: 'warn',
            summary: 'Google Account Found',
            detail: 'You previously registered using Google. Please login with Google.',
            life: 5000,
          });
          loading.login = false;
          return;
        }

        throw error;
      }

      // Check role directly before setting store stateto avoid polluting token cookies on failure
      const userId = data.user?.id;
      if (userId) {
        const supabase = useSupabase();
        const { data: roleData } = await supabase
          .from('user_role')
          .select(
            `
            role_name,
            roles (
              role_permissions (
                permissions (
                  name
                )
              )
            )
          `,
          )
          .eq('user_id', userId)
          .maybeSingle<UserRoleRecord>();

        const currentRole = roleData?.role_name;

        let fetchedPerms: string[] = [];
        if (roleData?.roles?.role_permissions) {
          fetchedPerms = roleData.roles.role_permissions
            .map((rp: RolePermissionRecord) => rp.permissions?.name)
            .filter((name): name is string => Boolean(name));
        }

        if (
          !currentRole ||
          (!fetchedPerms.includes('user_login_register') && !fetchedPerms.includes('company_login_register'))
        ) {
          toast.add({
            severity: 'error',
            summary: 'Access Denied',
            detail: 'You do not have permission to login to this application.',
            life: 5000,
          });
          await authService.logout();
          loading.login = false;
          return;
        }
      }

      await setToken(data.session?.access_token || '');
      const profile = await getProfile();

      // For company role users who don't have a profiles row,
      // create a minimal user object from auth data so isAuthenticated works
      if (!profile && data.user) {
        const minimalUser = {
          id: data.user.id,
          full_name: data.user.user_metadata?.full_name || null,
          gender: null,
          birth_date: null,
          phone: null,
          email: data.user.email || null,
          registration_method: 'email' as const,
        } as unknown as Profile;
        setUser(minimalUser);
      }

      const isRoleValid = await checkUserRole();
      if (!isRoleValid) {
        loading.login = false;
        return;
      }

      // FSD 5: an account pending deletion must be offered recovery rather than
      // dropped into the app as though nothing happened. Login itself cannot be
      // blocked -- Supabase Auth issues a token before any app code runs -- so
      // this redirect is the only gate.
      //
      // The state lives in kb-be's own `account_deletion_requests` table, NOT
      // on `profiles`, so it must be read via the RPC. Do not switch this back
      // to a field on `profile`: that field does not exist and would silently
      // never fire.
      const { getDeletionStatus } = useAccountDeletion();
      const deletion = await getDeletionStatus();
      if (deletion && deletion.status !== 'active') {
        hideModal();
        loading.login = false;
        await navigateTo('/recover-account');
        return;
      }

      hideModal();
      toast.add({ severity: 'success', summary: 'Success', detail: 'Login successful', life: 3000 });
      loading.login = false;

      // On mobile, navigate to home
      // Reset failed attempts counter and CAPTCHA state on success
      failedAttempts.value = 0;
      captchaRequired.value = false;

      if (viewportWidth.value < 1024) {
        await navigateTo('/');
      }
    } catch (err: unknown) {
      // Increment failed attempts safely (preventing NaN if HMR state is undefined)
      failedAttempts.value = (Number(failedAttempts.value) || 0) + 1;
      console.log('[AuthStore] Login failed attempt count:', failedAttempts.value);
      if (failedAttempts.value >= 5) {
        captchaRequired.value = true;
        console.log('[AuthStore] CAPTCHA is now REQUIRED');
      }

      if (err instanceof Error) {
        const message = captchaRequired.value
          ? 'Email atau Password salah. Silakan verifikasi CAPTCHA di bawah ini.'
          : err.message;
        toast.add({ severity: 'error', summary: 'Login Error', detail: message, life: 4000 });
      } else {
        toast.add({ severity: 'error', summary: 'Login Error', detail: 'An unknown error occurred', life: 4000 });
      }
      loading.login = false;
    }
  };

  const register = async (body: RegisterPayload) => {
    loading.login = true;
    resetError();

    try {
      // 1. Check if email is already registered in profiles table
      const { data: existingProfile } = await authService.getProfileByEmail(body.email);
      if (existingProfile) {
        // Use localized duplicate email error message via $i18n
        error.register = $i18n.t('auth.register.errors.email_already_registered');
        loading.login = false;
        return;
      }

      // 2. Proceed to sign up
      const { data: signUpData, error: signUpError } = await authService.signUp(body);

      if (signUpError) {
        if (
          signUpError.message?.toLowerCase().includes('user already registered') ||
          signUpError.message?.toLowerCase().includes('email already') ||
          signUpError.status === 422
        ) {
          // Use localized duplicate email error message via $i18n
          error.register = $i18n.t('auth.register.errors.email_already_registered');
          loading.login = false;
          return;
        }

        throw signUpError;
      }

      // 3. Supabase signUp returns fake user object with empty identities if user exists (to prevent email enumeration)
      if (signUpData?.user && Array.isArray(signUpData.user.identities) && signUpData.user.identities.length === 0) {
        // Use localized duplicate email error message via $i18n
        error.register = $i18n.t('auth.register.errors.email_already_registered');
        loading.login = false;
        return;
      }

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Registration successful. Please verify your email.',
        life: 3000,
      });

      localStorage.setItem('verify-otp-email', body.email);
      redirectPage(PAGE.OTP);
      loading.login = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (
          err.message?.toLowerCase().includes('user already registered') ||
          err.message?.toLowerCase().includes('email already')
        ) {
          // Use localized duplicate email error message via $i18n
          error.register = $i18n.t('auth.register.errors.email_already_registered');
        } else {
          toast.add({ severity: 'error', summary: 'Error', detail: err.message, life: 3000 });
        }
      } else {
        toast.add({ severity: 'error', summary: 'Error', detail: 'An unknown error occurred', life: 3000 });
      }
      loading.login = false;
    }
  };

  const resetPassword = async (email: string) => {
    loading.resetPassword = true;
    resetError();

    try {
      const redirectTo = `${window.location.origin}/update-password`;
      const { error } = await authService.resetPasswordForEmail(email, redirectTo);

      if (error) throw error;

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Password reset link sent to your email.',
        life: 5000,
      });

      if (viewportWidth.value >= 1024) {
        setPage(PAGE.LOGIN);
      } else {
        await navigateTo('/login');
      }

      loading.resetPassword = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.message, life: 3000 });
      } else {
        toast.add({ severity: 'error', summary: 'Error', detail: 'An unknown error occurred', life: 3000 });
      }
      loading.resetPassword = false;
    }
  };

  const updatePassword = async (password: string) => {
    loading.updatePassword = true;
    resetError();

    try {
      const { error } = await authService.updatePassword(password);

      if (error) throw error;

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Password updated successfully. Please login with your new password.',
        life: 5000,
      });

      // Clear session and redirect to login page
      await logout();
      if (viewportWidth.value < 1024) {
        await navigateTo('/login');
      } else {
        setPage(PAGE.LOGIN);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.message, life: 3000 });
      } else {
        toast.add({ severity: 'error', summary: 'Error', detail: 'An unknown error occurred', life: 3000 });
      }
    } finally {
      // Guarantee loading state termination across success, error, and redirect paths
      loading.updatePassword = false;
    }
  };

  const checkUserRole = async (): Promise<boolean> => {
    if (!user.value?.id) {
      return false;
    }

    if (userRole.value && userPermissions.value && userPermissions.value.length > 0) {
      if (
        !userPermissions.value.includes('user_login_register') &&
        !userPermissions.value.includes('company_login_register')
      ) {
        toast.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: `'${userRole.value}' Role does not have permission to login to this application.`,
          life: 5000,
        });
        await logout();
        return false;
      }
      return true;
    }

    try {
      const supabase = useSupabase();
      const { data: roleData, error } = await supabase
        .from('user_role')
        .select(
          `
          role_name,
          roles (
            role_permissions (
              permissions (
                name
              )
            )
          )
        `,
        )
        .eq('user_id', user.value.id)
        .maybeSingle<UserRoleRecord>();

      if (error) {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to check user role',
          life: 3000,
        });
        await logout();
        return false;
      }

      const role = roleData?.role_name || null;

      let fetchedPerms: string[] = [];
      if (roleData?.roles?.role_permissions) {
        fetchedPerms = roleData.roles.role_permissions
          .map((rp: RolePermissionRecord) => rp.permissions?.name)
          .filter((name): name is string => Boolean(name));
      }

      userRole.value = role;
      userPermissions.value = fetchedPerms;

      if (role) localStorage.setItem('user-role', role);
      localStorage.setItem('user-permissions', JSON.stringify(fetchedPerms));

      if (!role) {
        toast.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: 'User role not found',
          life: 3000,
        });
        await logout();
        return false;
      }

      if (!fetchedPerms.includes('user_login_register') && !fetchedPerms.includes('company_login_register')) {
        toast.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: `'${role}' Role does not have permission to login/register to this application.`,
          life: 5000,
        });
        await logout();
        return false;
      }

      return true;
    } catch (_err) {
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'An error occurred while checking access',
        life: 3000,
      });
      await logout();
      return false;
    }
  };

  const verifyOtp = async (body: VerifyOTP) => {
    loading.otp = true;
    resetError();

    try {
      const response = await authService.verifyOTP(body);
      await setToken(
        (response as unknown as { data: { session: { access_token: string } | null } }).data.session?.access_token ||
          '',
      );

      const {
        data: { user: authUser },
      } = await useSupabase().auth.getUser();

      if (!authUser?.id) {
        throw new Error('User not authenticated');
      }

      let profile = (await getProfile()) as Profile | null;

      const isProfileIncomplete =
        !profile || !profile.id || !profile.full_name || !profile.gender || !profile.birth_date || !profile.phone;

      if (isProfileIncomplete) {
        try {
          await authService.completeProfile({
            id: authUser.id,
            full_name: authUser.user_metadata?.full_name || null,
            gender: authUser.user_metadata?.gender || null,
            birth_date: authUser.user_metadata?.birth_date || null,
            phone: authUser.user_metadata?.phone || null,
            email: authUser.email || null,
            registration_method: ((authUser.app_metadata?.provider as string) || 'email') as 'email' | 'google',
          });

          profile = await getProfile();
        } catch (createError) {
          console.error('[verifyOtp] Failed to create/update profile:', createError);
          throw new Error('Failed to create user profile');
        }
      }

      if (!profile?.id) {
        throw new Error('Profile ID is missing');
      }

      try {
        await authService.assignUserRole(profile.id, 'user');
      } catch (roleError) {
        console.error('[verifyOtp] Failed to assign role:', roleError);
        toast.add({
          severity: 'warn',
          summary: 'Warning',
          detail: 'Role assignment failed, please contact admin',
          life: 3000,
        });
      }

      const isRoleValid = await checkUserRole();
      if (!isRoleValid) {
        loading.otp = false;
        hideModal();
        return;
      }

      const profileData = profile as Profile;
      if (viewportWidth.value < 1024) {
        hideModal();
        await navigateTo('/');
      } else {
        if (profileData?.full_name && profileData?.gender && profileData?.birth_date && profileData?.phone) {
          hideModal();
          // On desktop, stay on current page (modal is already hidden)
        } else {
          showModal(PAGE.COMPLETE_PROFILE);
        }
      }

      localStorage.removeItem('otp');
      loading.otp = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        error.otp = err.message;
        toast.add({ severity: 'error', summary: 'Verification Error', detail: err?.message, life: 3000 });
      } else if (typeof err === 'string') {
        error.otp = err;
        toast.add({ severity: 'error', summary: 'Verification Error', detail: err, life: 3000 });
      } else {
        error.otp = (err as Error)?.message || 'An unknown error occurred';
        toast.add({
          severity: 'error',
          summary: 'Verification Error',
          detail: (err as Error)?.message || 'An error occurred during verification',
          life: 3000,
        });
      }
      loading.otp = false;
    }
  };

  const getProfile = async () => {
    loading.getProfile = true;
    try {
      const response = await authService.getProfile();
      const responseData = response as unknown as { data: Profile | null };
      const profile = responseData.data;

      if (!profile) {
        // Profile not found, but don't show modal here
        // Profile completion check should be done in specific flows (e.g., applyNow)
        return null;
      }

      const {
        data: { user },
        error: userError,
      } = await useSupabase().auth.getUser();
      if (userError) throw userError;

      const mergedUser = {
        ...(profile as Profile),
        email: user?.email ?? null,
      };

      setUser(mergedUser);

      return mergedUser;
    } catch (err) {
      // Error fetching profile, but don't show modal here
      console.warn('[getProfile] Error:', err);
      return null;
    } finally {
      loading.getProfile = false;
    }
  };

  const completeProfile = async (body: CompleteProfile) => {
    loading.completeProfile = true;
    resetError();

    try {
      const {
        data: { user: authUser },
      } = await useSupabase().auth.getUser();

      if (!authUser?.id) {
        throw new Error('User not authenticated');
      }

      const profileData = {
        ...body,
        id: authUser.id,
      };

      await authService.completeProfile(profileData);

      await getProfile();

      if (viewportWidth.value > 640) {
        hideModal();
        // Stay on current page instead of redirecting to home
      } else {
        // For mobile, go back to previous page or stay on current page
        const router = useRouter();
        router.back();
      }
      loading.completeProfile = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        console.error('Caught an Error object:', err.message);
        error.otp = err.message;
        toast.add({ severity: 'error', summary: 'Error Message', detail: err?.message, life: 3000 });
      } else if (typeof err === 'string') {
        console.error('Caught a string error:', err);
        error.otp = err;
        toast.add({ severity: 'error', summary: 'Error Message', detail: err, life: 3000 });
      } else {
        const errorMessage = (err as Error)?.message || 'An unknown error occurred';
        console.error('Caught an error:', errorMessage);
        error.otp = errorMessage;
        toast.add({ severity: 'error', summary: 'Error Message', detail: errorMessage, life: 3000 });
      }
      loading.completeProfile = false;
    }
  };

  const logout = async () => {
    if (loading.logout) return;

    loading.logout = true;
    try {
      setPage(PAGE.LOGIN);
      localStorage.clear();
      setToken('');
      setUser(null);
      userRole.value = null;
      userPermissions.value = [];
      if (import.meta.client) {
        localStorage.removeItem('user-role');
        localStorage.removeItem('user-permissions');
      }

      // Clear archived jobs from job store
      const jobStore = useJobStore();
      jobStore.clearArchivedJobs();

      modalAuth.value = false;
      confirmLogout.value = false;

      // Now call network logout
      await authService.logout();

      await navigateTo('/');
      loading.logout = false;
    } catch (err: unknown) {
      if (err instanceof Error) {
        console.log('Caught an Error object:', err.message);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: err?.message,
          life: 3000,
        });
      } else if (typeof err === 'string') {
        console.log('Caught a string error:', err);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: err,
          life: 3000,
        });
      } else {
        const errorMessage = (err as Error)?.message || 'An unknown error occurred';
        console.log('Caught an error:', errorMessage);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: errorMessage,
          life: 3000,
        });
      }
      loading.logout = false;
    }
  };

  const signInWithGoogle = async () => {
    try {
      // Use full URL to return to current page after Google OAuth
      const currentUrl = window.location.href.split('#')[0];

      const { error } = await authService.signInWithGoogle(currentUrl);

      if (error) throw error;
    } catch (err: unknown) {
      if (err instanceof Error) {
        console.log('Caught an Error object:', err.message);
        toast.add({ severity: 'error', summary: 'Error Message', detail: err?.message, life: 3000 });
      } else if (typeof err === 'string') {
        console.log('Caught a string error:', err);
        toast.add({ severity: 'error', summary: 'Error Message', detail: err, life: 3000 });
      } else {
        const errorMessage = (err as Error)?.message || 'An unknown error occurred';
        console.log('Caught an error:', errorMessage);
        toast.add({ severity: 'error', summary: 'Error Message', detail: errorMessage, life: 3000 });
      }
    }
  };

  const setSession = async (body: SetSession, redirect = true) => {
    try {
      const response = await authService.setSession(body);

      const responseData = response as unknown as { data: { session: { access_token: string } | null } };
      await setToken(responseData.data.session?.access_token || '');

      const {
        data: { user: authUser },
        error: authError,
      } = await useSupabase().auth.getUser();

      if (authError) {
        throw new Error(`Auth error: ${authError.message}`);
      }

      if (!authUser?.id) {
        throw new Error('User not authenticated - no user ID');
      }

      try {
        const { data: existingProfile, error: checkError } = await useSupabase()
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();

        if (checkError && checkError.code !== 'PGRST116') {
          throw checkError;
        }

        let profile = existingProfile as Profile | null;
        let isNewProfile = false;

        if (!profile) {
          isNewProfile = true;

          const newProfileData = {
            id: authUser.id,
            full_name: authUser.user_metadata?.full_name || null,
            gender: authUser.user_metadata?.gender || null,
            birth_date: authUser.user_metadata?.birth_date || null,
            phone: authUser.user_metadata?.phone || null,
            email: authUser.email || null,
            registration_method: ((authUser.app_metadata?.provider as string) || 'google') as 'google' | 'email',
          } as unknown as never;

          const { data: createdProfile, error: createError } = await useSupabase()
            .from('profiles')
            .insert(newProfileData)
            .select()
            .single();

          if (createError) {
            throw new Error(`Failed to create profile: ${createError.message}`);
          }

          profile = createdProfile;
        }

        if (!profile || !profile.id) {
          throw new Error('Profile ID is still missing after creation attempt');
        }

        const mergedUser = {
          ...profile,
          email: authUser.email ?? null,
        };
        setUser(mergedUser);

        await nextTick();

        try {
          await authService.assignUserRole(profile.id, 'user');
        } catch (roleError) {
          console.error('[setSession] Failed to assign role:', roleError);
          toast.add({
            severity: 'warn',
            summary: 'Warning',
            detail: 'Role assignment failed, please contact admin',
            life: 3000,
          });
        }

        const isRoleValid = await checkUserRole();

        if (!isRoleValid) {
          return;
        }

        await new Promise((resolve) => setTimeout(resolve, 100));

        if (redirect) {
          if (profile?.full_name && profile?.gender && profile?.birth_date && profile?.phone) {
            if (isNewProfile) {
              window.location.href = '/';
            } else {
              await navigateTo('/', { replace: true });
            }
          } else {
            hideModal();
            if (viewportWidth.value >= 1024) {
              showModal(PAGE.COMPLETE_PROFILE);
            } else {
              await redirectPage(PAGE.COMPLETE_PROFILE);
            }
          }
        }
      } catch (profileError) {
        console.error('[setSession] Profile creation/check error:', profileError);
        throw profileError;
      }
    } catch (_err: unknown) {
      if (_err instanceof Error) {
        console.log('Caught an Error object:', _err.message);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: _err.message,
          life: 3000,
        });
      } else if (typeof _err === 'string') {
        console.log('Caught a string error:', _err);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: _err,
          life: 3000,
        });
      } else {
        const errorMessage = (_err as Error)?.message || 'An error occurred during session setup';
        console.log('Caught an error:', errorMessage);
        toast.add({
          severity: 'error',
          summary: 'Error Message',
          detail: errorMessage,
          life: 3000,
        });
      }
    }
  };

  return {
    modalAuth,
    page,
    showDropdown,
    loading,
    error,
    isAuthenticated,
    user,
    token,
    userRole,
    userPermissions,
    confirmLogout,
    viewportWidth,
    setPage,
    resetError,
    setToken,
    setUser,
    showModal,
    hideModal,
    sendOtp,
    register,
    checkUserRole,
    verifyOtp,
    getProfile,
    completeProfile,
    redirectPage,
    handleApplyNow,
    logout,
    signInWithGoogle,
    setSession,
    failedAttempts,
    captchaRequired,
    login,
    resetPassword,
    updatePassword,
  };
});
