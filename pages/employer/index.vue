<script setup lang="ts">
import type { ApplicationStage } from '~/src/types';

definePageMeta({
  layout: 'default',
});

interface EmployerAppRow {
  id: string;
  application_id: string;
  job_id: string;
  employer_org_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_jlpt: string;
  candidate_country: string;
  job_title: string;
  stage: ApplicationStage;
  status: string;
  interview_room?: string | null;
  interview_schedule?: string | null;
  audit_log: Array<{
    fromStage: string | null;
    toStage: string;
    actorPortal: string;
    actorUserId: string;
    timestampIso: string;
    note?: string;
  }>;
}

const employers = [
  { id: 'org-mirai', name: 'Mirai Precision Mfg. (Nagoya)' },
  { id: 'org-aoi', name: 'Aoi Elder Care Group (Osaka)' },
  { id: 'org-setouchi', name: 'Setouchi Smart Logistics (Kobe)' },
];

const selectedEmployerId = ref('org-mirai');
const applications = ref<EmployerAppRow[]>([]);
const companyJobs = ref<any[]>([]);
const loading = ref(true);
const guardBanner = ref<{ ok: boolean; text: string } | null>(null);
const newJobTitle = ref('');
const newJobPrefecture = ref('Aichi');
const newJobJlpt = ref('N3');
const creatingJob = ref(false);

const STAGE_NEXT_MAP: Partial<Record<ApplicationStage, ApplicationStage[]>> = {
  submitted: ['screening', 'rejected'],
  screening: ['interview', 'rejected'],
  interview: ['offer', 'rejected'],
  offer: ['placed', 'rejected'],
};

const fetchEmployerWorkspace = async () => {
  loading.value = true;
  try {
    const res = await $fetch<{ applications: EmployerAppRow[]; jobs: any[] }>('/api/portal/employer/workspace', {
      query: { employer_org_id: selectedEmployerId.value },
    });
    applications.value = res.applications || [];
    companyJobs.value = res.jobs || [];
  } finally {
    loading.value = false;
  }
};

watch(selectedEmployerId, fetchEmployerWorkspace, { immediate: true });

const advanceStage = async (app: EmployerAppRow, nextStage: ApplicationStage) => {
  guardBanner.value = null;
  try {
    const res = await $fetch<any>(`/api/portal/applications/${app.application_id}/transition`, {
      method: 'POST',
      body: {
        next_stage: nextStage,
        actor_portal: 'employer',
        actor_org_id: selectedEmployerId.value,
        note: `Employer portal advanced stage to ${nextStage}`,
      },
    });
    guardBanner.value = {
      ok: true,
      text: `Pipeline updated: ${app.candidate_name} -> ${res.application.stage} (audit logged)`,
    };
    await fetchEmployerWorkspace();
  } catch (err: any) {
    guardBanner.value = {
      ok: false,
      text: err?.data?.message || err?.message || 'Transition blocked by Edge Guard',
    };
  }
};

const testCrossTenantViolation = async () => {
  guardBanner.value = null;
  const wrongOrg = selectedEmployerId.value === 'org-mirai' ? 'org-aoi' : 'org-mirai';
  const targetApp = applications.value[0]?.application_id || 'app-demo-001';
  try {
    await $fetch(`/api/portal/applications/${targetApp}/transition`, {
      method: 'POST',
      body: {
        next_stage: 'screening',
        actor_portal: 'employer',
        actor_org_id: wrongOrg,
      },
    });
  } catch (err: any) {
    guardBanner.value = {
      ok: false,
      text: `[Edge Guard HTTP ${err?.statusCode || 403}] Blocked cross-tenant access: ${err?.data?.message || 'Employer claim cannot access another organization application'}`,
    };
  }
};

const submitNewJobPosting = async () => {
  if (!newJobTitle.value.trim()) return;
  creatingJob.value = true;
  try {
    await $fetch('/api/portal/employer/jobs', {
      method: 'POST',
      body: {
        employer_org_id: selectedEmployerId.value,
        title: newJobTitle.value.trim(),
        prefecture: newJobPrefecture.value,
        min_jlpt: newJobJlpt.value,
      },
    });
    newJobTitle.value = '';
    guardBanner.value = {
      ok: true,
      text: 'New requisition created with status = "pending_review". Approve it from the Admin Ops Console (/admin)!',
    };
    await fetchEmployerWorkspace();
  } finally {
    creatingJob.value = false;
  }
};
</script>

<template>
  <div class="mx-auto w-full max-w-[1240px] px-4 py-10 space-y-8 font-sans">
    <!-- Top Portal Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-6 text-white shadow-lg">
      <div>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-[11px] font-bold tracking-wide text-indigo-200 uppercase">
          <i class="pi pi-building"></i> Corporate Employer Portal (Tenant Isolated)
        </span>
        <h1 class="mt-2 text-2xl font-extrabold tracking-tight">Employer Recruiting & Interview Console</h1>
        <p class="mt-1 text-xs text-indigo-200">
          Scoped by <code>employer_org_id</code> via Edge Tenant Guard (<code>src/portalRouterGuard.ts</code>) and Pipeline State Machine.
        </p>
      </div>
      <div class="flex flex-col gap-2 min-w-[260px]">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">Active Employer Tenant</label>
        <select
          v-model="selectedEmployerId"
          class="rounded-xl border border-indigo-400/40 bg-white/10 px-3 py-2 text-xs font-semibold text-white outline-none"
        >
          <option v-for="emp in employers" :key="emp.id" :value="emp.id" class="text-slate-900">
            {{ emp.name }}
          </option>
        </select>
        <button
          type="button"
          class="rounded-xl border border-amber-300/60 bg-amber-500/20 px-3 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
          @click="testCrossTenantViolation"
        >
          <i class="pi pi-shield mr-1"></i> Simulate Cross-Tenant Read/Write Attack (403 Test)
        </button>
      </div>
    </div>

    <div
      v-if="guardBanner"
      :class="[
        'rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2',
        guardBanner.ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-rose-200 bg-rose-50 text-rose-800',
      ]"
    >
      <i :class="guardBanner.ok ? 'pi pi-check-circle' : 'pi pi-ban'"></i>
      <span>{{ guardBanner.text }}</span>
    </div>

    <!-- Applicant Pipeline Cards -->
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-extrabold text-slate-900">Applicant Pipeline ({{ applications.length }} Scoped Candidates)</h2>
        <NuxtLink to="/applied-job" class="text-xs font-bold text-[#0098a1] hover:underline">
          Compare Live in Candidate Portal ->
        </NuxtLink>
      </div>

      <div v-if="loading" class="py-12 text-center text-xs text-slate-500">Loading scoped applicant pipeline...</div>

      <div v-else class="grid grid-cols-1 gap-4">
        <div
          v-for="app in applications"
          :key="app.application_id"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-base font-bold text-slate-900">{{ app.candidate_name }}</span>
                <span class="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                  JLPT {{ app.candidate_jlpt }}
                </span>
                <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                  {{ app.candidate_country }}
                </span>
              </div>
              <p class="mt-1 text-xs text-slate-500">
                Role: <strong class="text-slate-700">{{ app.job_title }}</strong> &middot; App ID: <code>{{ app.application_id }}</code>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800 uppercase">
                Stage: {{ app.stage }}
              </span>
              <button
                v-for="nextStage in STAGE_NEXT_MAP[app.stage] || []"
                :key="nextStage"
                type="button"
                class="rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                :class="nextStage === 'rejected' ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-indigo-600 text-white hover:bg-indigo-700'"
                @click="advanceStage(app, nextStage)"
              >
                Move to {{ nextStage }}
              </button>
            </div>
          </div>

          <div v-if="app.interview_room" class="rounded-xl bg-blue-50/70 border border-blue-200 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 text-blue-900">
            <span>
              <i class="pi pi-video mr-1.5"></i>
              <strong>Video Interview:</strong> {{ app.interview_schedule }} &middot; Room: <code>https://meet.kakehashi-bridge.example/{{ app.interview_room }}</code>
            </span>
            <span class="text-[11px] font-semibold text-blue-700">JST / ICT Synchronized</span>
          </div>

          <div v-if="app.audit_log?.length" class="border-t border-slate-100 pt-3">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Pipeline Audit Trail</p>
            <div class="space-y-1">
              <div v-for="(entry, i) in app.audit_log" :key="i" class="text-[11px] text-slate-600 flex flex-wrap gap-2">
                <span class="font-mono text-slate-400">{{ entry.timestampIso.slice(0, 16) }}</span>
                <span class="font-semibold text-slate-800">{{ entry.fromStage || 'init' }} -> {{ entry.toStage }}</span>
                <span class="rounded bg-slate-100 px-1.5 text-[10px]">{{ entry.actorPortal }}</span>
                <span v-if="entry.note" class="text-slate-500">— {{ entry.note }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Employer Job Requisitions + Create Form -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 class="text-base font-extrabold text-slate-900">Tenant Job Postings ({{ companyJobs.length }})</h2>
        <div class="space-y-2.5">
          <div
            v-for="job in companyJobs"
            :key="job.id"
            class="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs"
          >
            <div>
              <p class="font-bold text-slate-900">{{ job.title }}</p>
              <p class="text-slate-500">{{ job.prefecture }}, {{ job.city }} &middot; Min JLPT: {{ job.min_jlpt || 'N4' }}</p>
            </div>
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
              :class="job.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
            >
              {{ job.status }}
            </span>
          </div>
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 class="text-base font-extrabold text-slate-900">Submit New Requisition</h2>
        <p class="text-xs text-slate-500">Creates a pending job posting requiring Admin Ops moderation before appearing on Candidate Job Lists.</p>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 mb-1">Role Title</label>
            <input
              v-model="newJobTitle"
              type="text"
              placeholder="e.g. Automated CNC Cell Technician"
              class="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
            />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Prefecture</label>
              <input v-model="newJobPrefecture" type="text" class="w-full rounded-xl border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Min JLPT</label>
              <select v-model="newJobJlpt" class="w-full rounded-xl border border-slate-200 px-3 py-2">
                <option value="N5">N5</option>
                <option value="N4">N4</option>
                <option value="N3">N3</option>
                <option value="N2">N2</option>
                <option value="N1">N1</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            :disabled="creatingJob || !newJobTitle.trim()"
            class="w-full rounded-xl bg-indigo-600 py-2.5 font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            @click="submitNewJobPosting"
          >
            {{ creatingJob ? 'Submitting...' : 'Submit for Admin Moderation' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
