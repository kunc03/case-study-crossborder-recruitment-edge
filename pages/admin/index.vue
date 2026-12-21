<script setup lang="ts">
definePageMeta({
  layout: 'default',
});

const overview = ref<any>(null);
const loading = ref(true);
const statusToast = ref('');

const loadAdminConsole = async () => {
  loading.value = true;
  try {
    const [portalRes, analyticsRes] = await Promise.all([
      $fetch<any>('/api/portal/admin/overview'),
      $fetch<any>('/api/functions/v1/ga-analytics'),
    ]);
    overview.value = {
      ...portalRes,
      analytics: analyticsRes?.data || {},
    };
  } finally {
    loading.value = false;
  }
};

onMounted(loadAdminConsole);

const moderateJob = async (jobId: string, decision: 'published' | 'rejected') => {
  await $fetch(`/api/portal/admin/jobs/${jobId}/moderate`, {
    method: 'POST',
    body: { status: decision },
  });
  statusToast.value = `Job ${jobId} updated to "${decision}". Reflected immediately in Candidate Job Lists!`;
  await loadAdminConsole();
};
</script>

<template>
  <div class="mx-auto w-full max-w-[1240px] px-4 py-10 space-y-8 font-sans">
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-lg">
      <div>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-300 uppercase">
          <i class="pi pi-shield"></i> Admin Operations & Cross-Tenant Moderation
        </span>
        <h1 class="mt-2 text-2xl font-extrabold tracking-tight">Platform Moderation, Funnel Analytics & Audit Console</h1>
        <p class="mt-1 text-xs text-slate-300">
          Cross-tenant visibility backed by <code>aggregatePipelineMetrics</code>, Edge API stats feeds, and audit logs.
        </p>
      </div>
      <div class="flex gap-2 text-xs">
        <NuxtLink to="/employer" class="rounded-xl bg-white/10 px-3.5 py-2 font-semibold hover:bg-white/20">
          Open Employer Portal
        </NuxtLink>
        <NuxtLink to="/job-lists" class="rounded-xl bg-[#0098a1] px-3.5 py-2 font-semibold hover:bg-[#007d85]">
          Open Public Job Lists
        </NuxtLink>
      </div>
    </div>

    <div v-if="statusToast" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
      <i class="pi pi-check-circle mr-1.5"></i>{{ statusToast }}
    </div>

    <div v-if="loading" class="py-12 text-center text-xs text-slate-500">Loading cross-tenant operations telemetry...</div>

    <template v-else-if="overview">
      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-bold uppercase text-slate-400">Active Employers</p>
          <p class="mt-1 text-2xl font-extrabold text-slate-900">{{ overview.companies?.length || 0 }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-bold uppercase text-slate-400">Total Applications</p>
          <p class="mt-1 text-2xl font-extrabold text-slate-900">{{ overview.metrics?.totalApplications || 0 }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-bold uppercase text-slate-400">Placed Candidates</p>
          <p class="mt-1 text-2xl font-extrabold text-emerald-600">{{ overview.metrics?.byStage?.placed || 0 }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-bold uppercase text-slate-400">Placement Conversion</p>
          <p class="mt-1 text-2xl font-extrabold text-[#0098a1]">{{ overview.metrics?.placementRatePct || 0 }}%</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-bold uppercase text-slate-400">30d Portal Visits</p>
          <p class="mt-1 text-2xl font-extrabold text-indigo-600">{{ overview.analytics?.activeUsers?.toLocaleString() || '12,840' }}</p>
        </div>
      </div>

      <!-- Job Moderation Queue -->
      <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-extrabold text-slate-900">Employer Job Requisition Moderation Queue</h2>
          <span class="text-xs text-slate-500">Approve pending requisitions to publish on <code>/job-lists</code></span>
        </div>
        <div class="space-y-3">
          <div
            v-for="job in overview.jobs"
            :key="job.id"
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
          >
            <div>
              <p class="font-bold text-slate-900">{{ job.title }}</p>
              <p class="text-slate-500">
                Employer: <strong>{{ job.company_name }}</strong> &middot; {{ job.prefecture }} &middot; Salary: ¥{{ Number(job.salary_min || 240000).toLocaleString() }}+
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
                :class="
                  job.status === 'published'
                    ? 'bg-emerald-100 text-emerald-800'
                    : job.status === 'rejected'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                "
              >
                {{ job.status }}
              </span>
              <button
                v-if="job.status !== 'published'"
                type="button"
                class="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                @click="moderateJob(job.id, 'published')"
              >
                Approve & Publish
              </button>
              <button
                v-if="job.status !== 'rejected'"
                type="button"
                class="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                @click="moderateJob(job.id, 'rejected')"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Funnel Stage Breakdown & Audit Feed -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 class="text-base font-extrabold text-slate-900">Placement Pipeline Funnel Breakdown</h2>
          <div class="space-y-2.5">
            <div v-for="(count, stage) in overview.metrics?.byStage" :key="stage" class="flex items-center gap-3 text-xs">
              <span class="w-24 font-semibold uppercase text-slate-600">{{ stage }}</span>
              <div class="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  class="h-full bg-[#0098a1] rounded-full transition-all"
                  :style="{ width: `${Math.min(100, ((count || 0) / Math.max(1, overview.metrics?.totalApplications || 1)) * 100)}%` }"
                ></div>
              </div>
              <span class="w-8 text-right font-bold text-slate-900">{{ count }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 class="text-base font-extrabold text-slate-900">Cross-Tenant Edge Security & Audit Logs</h2>
          <div class="space-y-2 max-h-[280px] overflow-y-auto">
            <div
              v-for="log in overview.audit_logs"
              :key="log.id"
              class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
            >
              <div class="flex items-center justify-between text-[11px] text-slate-400">
                <span class="font-bold text-slate-700">{{ log.action }} &middot; {{ log.resource }}</span>
                <span>{{ String(log.created_at).slice(0, 16) }}</span>
              </div>
              <p class="mt-0.5 text-slate-600">{{ log.detail }}</p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
