<template>
  <div
    class="fixed bottom-4 right-4 z-[9990] flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-sans text-slate-700 shadow-xl backdrop-blur"
  >
    <span class="hidden sm:inline-flex items-center gap-1 px-2 font-bold text-[#0098a1]">
      <i class="pi pi-sitemap"></i>
      3-Portal Edge Demo
    </span>
    <NuxtLink
      to="/"
      class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-teal-50 hover:text-teal-700"
      :class="!route.path.startsWith('/employer') && !route.path.startsWith('/admin') ? 'bg-[#0098a1] text-white font-semibold' : ''"
    >
      <i class="pi pi-user text-[10px]"></i>
      Candidate
    </NuxtLink>
    <NuxtLink
      to="/employer"
      class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-indigo-50 hover:text-indigo-700"
      :class="route.path.startsWith('/employer') ? 'bg-indigo-600 text-white font-semibold' : ''"
    >
      <i class="pi pi-building text-[10px]"></i>
      Employer Portal
    </NuxtLink>
    <NuxtLink
      to="/admin"
      class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-slate-100"
      :class="route.path.startsWith('/admin') ? 'bg-slate-900 text-white font-semibold' : ''"
    >
      <i class="pi pi-shield text-[10px]"></i>
      Admin Ops
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
</script>
