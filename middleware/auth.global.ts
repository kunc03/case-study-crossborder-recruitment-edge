import { useAuthStore } from '~/stores/auth';
import { PAGE, type UserRoleRecord, type RolePermissionRecord } from '~/types/auth';

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore();
  const { user, token, userRole } = storeToRefs(authStore);
  const supabase = useSupabase();

  const publicRoutes = ['login', 'verification'];
  const protectedRoutes = ['profile', 'archive-jobs', 'payment-history', 'portfolio'];

  // Account deletion / recovery pages. Deliberately NOT in protectedRoutes: the
  // mobile handoff arrives with its session in the URL fragment, which is only
  // read client-side in onMounted, so there is no session yet at middleware time
  // and adding them would bounce every mobile user straight back to '/'.
  // They are also exempted from the profile-completion prompt in step 5, which
  // would otherwise stack a modal over the recovery choice or redirect a mobile
  // user to /profile/complete mid-flow.
  const deletionRoutes = ['delete-account', 'recover-account'];
  const isDeletionRoute = deletionRoutes.includes(to.name as string);

  // 1. Protect routes that require authentication
  if (protectedRoutes.includes(to.name as string) && !authStore.isAuthenticated) {
    if (to.path !== '/') return navigateTo('/');
    return;
  }

  // 2. Redirect authenticated users away from public-only routes
  if (authStore.isAuthenticated && publicRoutes.includes(to.name as string)) {
    if (to.path !== '/') return navigateTo('/');
    return;
  }

  // 3. Redirect authenticated users with complete profiles away from profile-complete page
  if (
    authStore.isAuthenticated &&
    user.value?.full_name &&
    user.value?.gender &&
    user.value?.birth_date &&
    to.name === 'profile-complete'
  ) {
    if (to.path !== '/') return navigateTo('/');
    return;
  }

  // 4. Role Authorization Logic
  if (authStore.isAuthenticated && user.value?.id) {
    try {
      // Use cached role if available
      let currentRole = userRole.value;
      let currentPerms = authStore.userPermissions;

      if (!currentRole || !currentPerms || currentPerms.length === 0) {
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
          console.error('Error fetching user role:', error.message);
          if (to.path === '/') return;
          return navigateTo('/');
        }

        currentRole = roleData?.role_name || null;

        let fetchedPerms: string[] = [];
        if (roleData?.roles?.role_permissions) {
          fetchedPerms = roleData.roles.role_permissions
            .map((rp: RolePermissionRecord) => rp.permissions?.name)
            .filter((name): name is string => Boolean(name));
        }
        currentPerms = fetchedPerms;

        userRole.value = currentRole;
        authStore.userPermissions = currentPerms;

        if (import.meta.client) {
          if (currentRole) localStorage.setItem('user-role', currentRole);
          localStorage.setItem('user-permissions', JSON.stringify(currentPerms));
        }
      }

      // Allow Candidate, Employer, and Admin portal permissions in this unified multi-portal showcase
      const allowedPortalPerms = ['user_login_register', 'company_login_register', 'admin_portal_access'];
      if (
        currentRole &&
        currentRole !== 'admin' &&
        !allowedPortalPerms.some((perm) => currentPerms.includes(perm))
      ) {
        console.warn(`Access denied: role \`${currentRole}\` does not have login permission for this application.`);
        await authStore.logout();
        if (to.path === '/') return;
        return navigateTo('/');
      }
    } catch (err) {
      console.error('Unexpected error checking role:', err);
      if (to.path === '/') return;
      return navigateTo('/');
    }
  }

  // 5. Profile Completion Prompt (scoped strictly to Candidate profile/apply flows)
  if (import.meta.client && token.value && !isDeletionRoute && (to.path === '/profile' || to.path.includes('/apply-job'))) {
    await nextTick();
    setTimeout(() => {
      if (!user.value?.full_name || !user.value?.gender || !user.value?.birth_date) {
        if (!authStore.modalAuth && to.path !== '/profile/complete') {
          if (window.innerWidth > 640) {
            authStore.showModal(PAGE.COMPLETE_PROFILE);
          } else if (to.name !== 'profile-complete') {
            navigateTo('/profile/complete');
          }
        }
      }
    }, 200);
  }
});
