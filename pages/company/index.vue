<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { useAllCompanyStore } from '@/stores/company';
import type { CompanyCard } from '~/types/company';

const companyStore = useAllCompanyStore();
const { locale } = useI18n();

onMounted(() => {
  companyStore.fetchAllCompanies(locale.value);
});

watch(locale, (newLang) => {
  companyStore.fetchAllCompanies(newLang);
});

const rawCompanies = computed<CompanyCard[]>(() => companyStore.companies || []);
const loading = computed(() => companyStore.loading);

// State filter & pagination
const searchQuery = ref('');
const activeFilter = ref<'all' | 'jobs'>('all');
const sortOption = ref<'az' | 'jobs'>('az');
const currentPage = ref(1);
const perPage = 10;

// Reset page to 1 whenever filters change
watch([searchQuery, activeFilter, sortOption], () => {
  currentPage.value = 1;
});

// Filter & Sort logic
const filteredCompanies = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const list = rawCompanies.value.filter((co) => {
    const name = (co.company_name || '').toLowerCase();
    const desc = (co.company_description || '').toLowerCase();
    const matchesQuery = !q || name.includes(q) || desc.includes(q);
    const matchesFilter = activeFilter.value !== 'jobs' || (co.job_postings_count ?? 0) > 0;
    return matchesQuery && matchesFilter;
  });

  return list.sort((a, b) => {
    const jobsA = a.job_postings_count ?? 0;
    const jobsB = b.job_postings_count ?? 0;
    if (sortOption.value === 'jobs' && jobsA !== jobsB) {
      return jobsB - jobsA;
    }
    return (a.company_name || '').localeCompare(b.company_name || '', locale.value || 'id', {
      sensitivity: 'base',
    });
  });
});

const totalPages = computed(() => {
  return Math.max(1, Math.ceil(filteredCompanies.value.length / perPage));
});

// Paginated items
const paginatedCompanies = computed(() => {
  const start = (currentPage.value - 1) * perPage;
  return filteredCompanies.value.slice(start, start + perPage);
});

// Pagination list generation (e.g. 1 ... 4 5 6 ... 12)
const pageList = computed(() => {
  const last = totalPages.value;
  const cur = currentPage.value;
  if (last <= 7) {
    const all: (number | string)[] = [];
    for (let i = 1; i <= last; i++) all.push(i);
    return all;
  }
  const out: (number | string)[] = [1];
  let from = Math.max(2, cur - 1);
  let to = Math.min(last - 1, cur + 1);
  if (cur <= 3) {
    from = 2;
    to = 4;
  }
  if (cur >= last - 2) {
    from = last - 3;
    to = last - 1;
  }
  if (from > 2) out.push('gap-start');
  for (let p = from; p <= to; p++) out.push(p);
  if (to < last - 1) out.push('gap-end');
  out.push(last);
  return out;
});

function scrollToTools() {
  nextTick(() => {
    const toolsEl = document.getElementById('co-tools');
    if (toolsEl) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      toolsEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  });
}

function setPage(p: number) {
  if (p < 1 || p > totalPages.value) return;
  currentPage.value = p;
  scrollToTools();
}

function clearSearch() {
  searchQuery.value = '';
}

function resetAllFilters() {
  searchQuery.value = '';
  activeFilter.value = 'all';
  sortOption.value = 'az';
  currentPage.value = 1;
}
</script>

<template>
  <main class="co">
    <PagesCompanyHero :total-count="rawCompanies.length" />

    <div class="co-wrap">
      <!-- Panel Pencarian & Filter -->
      <div id="co-tools" class="co-tools" role="search">
        <label class="co-search">
          <span class="sr-only">Cari perusahaan</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            id="co-q"
            v-model="searchQuery"
            type="search"
            placeholder="Cari perusahaan…"
            autocomplete="off"
            @keydown.esc="clearSearch"
          />
          <button v-if="searchQuery" type="button" class="co-clear" aria-label="Hapus pencarian" @click="clearSearch">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </label>

        <div class="co-row">
          <div class="co-filters" role="group" aria-label="Filter perusahaan">
            <button type="button" class="co-chip" :aria-pressed="activeFilter === 'all'" @click="activeFilter = 'all'">
              Semua
            </button>
            <button
              type="button"
              class="co-chip"
              :aria-pressed="activeFilter === 'jobs'"
              @click="activeFilter = 'jobs'"
            >
              Ada lowongan
            </button>
          </div>

          <label class="co-sort">
            Urutkan
            <select id="co-sort" v-model="sortOption">
              <option value="az">Nama A–Z</option>
              <option value="jobs">Lowongan terbanyak</option>
            </select>
          </label>
        </div>
      </div>

      <!-- Count Header -->
      <p v-if="filteredCompanies.length > 0" id="co-count" class="co-count" aria-live="polite">
        Menampilkan
        <strong>
          {{ (currentPage - 1) * perPage + 1 }}–{{ Math.min(currentPage * perPage, filteredCompanies.length) }}
        </strong>
        dari {{ filteredCompanies.length }} perusahaan
      </p>

      <!-- Skeleton Loading State -->
      <div v-if="loading" class="grid gap-4 py-8">
        <div v-for="n in 3" :key="n" class="h-36 w-full animate-pulse rounded-3xl bg-white/70"></div>
      </div>

      <!-- Daftar Perusahaan -->
      <ul v-else-if="filteredCompanies.length > 0" id="co-list" class="co-list">
        <PagesCompanyCard
          v-for="company in paginatedCompanies"
          :key="company.id"
          :company="company"
          :search-query="searchQuery"
        />
      </ul>

      <!-- Keadaan Kosong (Empty State) -->
      <div v-else id="co-empty" class="co-empty">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
          <path d="M8.5 11h5" />
        </svg>
        <h3>Perusahaan tidak ditemukan</h3>
        <p>Coba kata kunci lain atau ubah filter yang dipilih.</p>
        <button id="co-reset" type="button" @click="resetAllFilters">Reset pencarian</button>
      </div>

      <!-- Pagination -->
      <nav v-if="totalPages > 1 && filteredCompanies.length > 0" class="co-pager" aria-label="Navigasi halaman">
        <button
          type="button"
          class="co-pg co-pg--nav"
          :disabled="currentPage <= 1"
          aria-label="Halaman sebelumnya"
          @click="setPage(currentPage - 1)"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
          <span>Sebelumnya</span>
        </button>

        <ol class="co-pages">
          <template v-for="item in pageList" :key="item">
            <li v-if="typeof item === 'string'" class="co-gap" aria-hidden="true">…</li>
            <li v-else>
              <button
                type="button"
                class="co-pg"
                :aria-current="item === currentPage ? 'page' : undefined"
                :aria-label="item === currentPage ? `Halaman ${item}, halaman saat ini` : `Ke halaman ${item}`"
                @click="setPage(item)"
              >
                {{ item }}
              </button>
            </li>
          </template>
        </ol>

        <button
          type="button"
          class="co-pg co-pg--nav"
          :disabled="currentPage >= totalPages"
          aria-label="Halaman berikutnya"
          @click="setPage(currentPage + 1)"
        >
          <span>Berikutnya</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </nav>
    </div>
  </main>
</template>

<style scoped>
.co {
  --co-teal: #00bfcb;
  --co-teal-dark: #077c87;
  --co-tint: #ddf6f8;
  --co-ink: #0c2b36;
  --co-text: #4b6169;
  --co-muted: #7a8c93;
  --co-line: #e1ecee;
  --co-font: 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;

  font-family: var(--co-font);
  color: var(--co-text);
  background: #f4f9fa;
  min-height: 100vh;
  overflow-x: clip;
}

.co *,
.co *::before,
.co *::after {
  box-sizing: border-box;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

/* Panel Pencarian */
.co-wrap {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 24px 96px;
}

.co-tools {
  position: relative;
  z-index: 2;
  margin-top: -48px;
  display: grid;
  gap: 14px;
  padding: 18px;
  background: #fff;
  border: 1px solid var(--co-line);
  border-radius: 24px;
  box-shadow: 0 24px 48px -28px rgba(7, 60, 70, 0.45);
  scroll-margin-top: 16px;
}

.co-search {
  position: relative;
  display: block;
}

.co-search > svg {
  position: absolute;
  left: 18px;
  top: 50%;
  width: 20px;
  height: 20px;
  margin-top: -10px;
  color: var(--co-teal-dark);
  pointer-events: none;
}

.co-search input {
  width: 100%;
  height: 54px;
  padding: 0 48px 0 50px;
  border: 1.5px solid var(--co-line);
  border-radius: 16px;
  background: #f7fbfc;
  font-weight: 500;
  font-size: 16px;
  line-height: 1;
  font-family: var(--co-font);
  color: var(--co-ink);
  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.co-search input::placeholder {
  color: var(--co-muted);
}

.co-search input::-webkit-search-cancel-button {
  display: none;
}

.co-search input:focus {
  background: #fff;
  border-color: var(--co-teal);
  box-shadow: 0 0 0 4px rgba(0, 191, 203, 0.18);
}

.co-clear {
  position: absolute;
  right: 10px;
  top: 50%;
  width: 34px;
  height: 34px;
  margin-top: -17px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--co-muted);
  cursor: pointer;
}

.co-clear:hover {
  background: var(--co-tint);
  color: var(--co-teal-dark);
}

.co-clear svg {
  width: 18px;
  height: 18px;
}

.co-clear:focus-visible {
  outline: 3px solid var(--co-teal);
}

.co-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
}

.co-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.co-chip {
  padding: 9px 16px;
  border-radius: 999px;
  border: 1.5px solid var(--co-line);
  background: #fff;
  color: var(--co-text);
  font-weight: 600;
  font-size: 14px;
  line-height: 1;
  font-family: var(--co-font);
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease;
}

.co-chip:hover {
  border-color: var(--co-teal);
  color: var(--co-teal-dark);
}

.co-chip[aria-pressed='true'] {
  background: var(--co-teal-dark);
  border-color: var(--co-teal-dark);
  color: #fff;
}

.co-chip:focus-visible,
.co-sort select:focus-visible {
  outline: 3px solid var(--co-teal);
  outline-offset: 2px;
}

.co-sort {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--co-muted);
}

.co-sort select {
  height: 40px;
  padding: 0 34px 0 14px;
  border: 1.5px solid var(--co-line);
  border-radius: 12px;
  background: #fff
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23077C87' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
    no-repeat right 10px center / 16px;
  -webkit-appearance: none;
  appearance: none;
  font-weight: 600;
  font-size: 14px;
  line-height: 1;
  font-family: var(--co-font);
  color: var(--co-ink);
  cursor: pointer;
}

.co-count {
  margin: 28px 4px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--co-muted);
}

.co-count strong {
  color: var(--co-ink);
}

/* Daftar Perusahaan */
.co-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 16px;
}

/* Pagination */
.co-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px 8px;
  margin-top: 32px;
}

.co-pages {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.co-pg {
  min-width: 44px;
  height: 44px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1.5px solid var(--co-line);
  border-radius: 14px;
  background: #fff;
  color: var(--co-ink);
  font-weight: 700;
  font-size: 15px;
  line-height: 1;
  font-family: var(--co-font);
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease;
}

.co-pg svg {
  width: 18px;
  height: 18px;
}

.co-pg:hover:not(:disabled):not([aria-current='page']) {
  border-color: var(--co-teal);
  color: var(--co-teal-dark);
  transform: translateY(-1px);
}

.co-pg[aria-current='page'] {
  background: var(--co-teal-dark);
  border-color: var(--co-teal-dark);
  color: #fff;
  cursor: default;
  box-shadow: 0 10px 20px -10px rgba(7, 124, 135, 0.7);
}

.co-pg:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.co-pg:focus-visible {
  outline: 3px solid var(--co-teal);
  outline-offset: 2px;
}

.co-gap {
  min-width: 28px;
  text-align: center;
  color: var(--co-muted);
  font-weight: 700;
  user-select: none;
}

/* Empty State */
.co-empty {
  margin-top: 8px;
  padding: 56px 24px;
  text-align: center;
  background: #fff;
  border: 1.5px dashed #bfd6da;
  border-radius: 24px;
}

.co-empty svg {
  width: 44px;
  height: 44px;
  margin: 0 auto;
  color: var(--co-teal-dark);
}

.co-empty h3 {
  margin: 14px 0 6px;
  font-size: 20px;
  font-weight: 800;
  color: var(--co-ink);
}

.co-empty p {
  margin: 0 0 20px;
  color: var(--co-muted);
}

.co-empty button {
  padding: 12px 22px;
  border-radius: 999px;
  border: 1.5px solid var(--co-teal-dark);
  background: transparent;
  color: var(--co-teal-dark);
  font-weight: 700;
  font-size: 14px;
  line-height: 1;
  font-family: var(--co-font);
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.co-empty button:hover {
  background: var(--co-teal-dark);
  color: #fff;
}

/* Responsiveness: Ponsel */
@media (max-width: 559px) {
  .co-wrap {
    padding-left: 16px;
    padding-right: 16px;
  }
  .co-tools {
    padding: 14px;
    border-radius: 20px;
  }
  .co-row {
    flex-direction: column;
    align-items: stretch;
  }
  .co-sort {
    justify-content: space-between;
  }
  .co-pager {
    gap: 12px 6px;
  }
  .co-pages {
    gap: 4px;
  }
  .co-pg {
    min-width: 38px;
    height: 40px;
    padding: 0 8px;
    border-radius: 12px;
    font-size: 14px;
  }
  .co-pg--nav span {
    display: none;
  }
  .co-gap {
    min-width: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .co-pg,
  .co-search input {
    transition: none;
  }
}
</style>
