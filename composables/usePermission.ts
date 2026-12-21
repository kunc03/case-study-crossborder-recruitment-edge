import { useAuthStore } from '~/stores/auth';
import { computed } from 'vue';

export const usePermission = () => {
  const authStore = useAuthStore();

  const permissions = computed(() => {
    return authStore.userPermissions || [];
  });

  const can = (permissionName: string): boolean => {
    return permissions.value.includes(permissionName);
  };

  const hasRole = (role: string): boolean => {
    return authStore.userRole === role;
  };

  return {
    permissions,
    can,
    hasRole,
  };
};
