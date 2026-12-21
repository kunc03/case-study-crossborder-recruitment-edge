<script setup lang="ts">
import type { Company } from '~/types/company';

const props = defineProps<{
  company: Company | null;
  loading?: boolean;
}>();

const employeeRange = computed(() => {
  if (!props.company) return null;
  if (props.company.no_employee_start && props.company.no_employee_end) {
    return `${props.company.no_employee_start} ~ ${props.company.no_employee_end}`;
  } else if (props.company.no_employee_start) {
    return `${props.company.no_employee_start}+`;
  } else if (props.company.no_employee_end) {
    return `${props.company.no_employee_end}`;
  }
  return null;
});
</script>

<template>
  <div class="divide-y divide-gray-200">
    <!-- Number of Employees -->
    <section v-if="employeeRange" class="space-y-3 pb-6">
      <div class="flex items-center gap-2">
        <svg class="text-primary-500 h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
          <path
            d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
          />
        </svg>
        <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.employee_count_title') }}</p>
      </div>
      <p class="text-sm text-gray-700">{{ employeeRange }}</p>
    </section>

    <!-- Facilities / Benefits Provided -->
    <section v-if="company?.facilities && company.facilities.length > 0" class="space-y-3 pt-6">
      <div class="flex items-center gap-2">
        <svg class="text-primary-500 h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
          />
        </svg>
        <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.facilities_title') }}</p>
      </div>
      <div class="flex flex-wrap gap-x-6 gap-y-2">
        <div
          v-for="facility in company.facilities"
          :key="facility.id"
          class="flex items-center gap-2 text-sm text-gray-700"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-gray-700"></span>
          <span>{{ facility.facility }}</span>
        </div>
      </div>
    </section>
  </div>
</template>
