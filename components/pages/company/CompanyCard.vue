<script setup lang="ts">
import { ref } from 'vue';
import type { CompanyCard } from '~/types/company';
import { getImageUrl } from '~/composables/useSupabase';

const props = defineProps<{
  company: CompanyCard;
  searchQuery?: string;
}>();

const isDescriptionOpen = ref(false);

const companyLogo = computed(() => {
  if (props.company?.company_logo) {
    return getImageUrl(props.company.company_logo);
  }
  return '/images/no-data.svg';
});

const jobsCount = computed(() => props.company?.job_postings_count ?? 0);

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[c] || c;
  });
}

function highlight(text: string, q?: string): string {
  if (!text) return '';
  if (!q || !q.trim()) return escapeHtml(text);
  const trimmed = q.trim();
  const re = new RegExp(`(${trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text
    .split(re)
    .map((part, i) => (i % 2 === 1 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join('');
}
</script>

<template>
  <li class="co-item">
    <article class="co-card">
      <div class="co-logo">
        <img
          :src="companyLogo"
          :alt="props.company.company_name ? `Logo ${props.company.company_name}` : 'Logo Perusahaan'"
          loading="lazy"
        />
      </div>

      <div class="co-body">
        <h3 class="co-name" v-html="highlight(props.company.company_name, props.searchQuery)"></h3>
        <p
          class="co-desc"
          :class="{ 'is-open': isDescriptionOpen }"
          v-html="highlight(props.company.company_description, props.searchQuery)"
        ></p>
        <button
          v-if="(props.company.company_description?.length || 0) > 120"
          type="button"
          class="co-more"
          :aria-expanded="isDescriptionOpen"
          @click="isDescriptionOpen = !isDescriptionOpen"
        >
          {{ isDescriptionOpen ? 'Lebih sedikit' : 'Selengkapnya' }}
        </button>
      </div>

      <div class="co-side">
        <span class="co-jobs" :class="jobsCount > 0 ? 'is-active' : 'is-empty'">
          <b>{{ jobsCount }} Job</b>
          <small>{{ jobsCount > 0 ? 'Lowongan tersedia' : 'Belum ada lowongan' }}</small>
        </span>
        <NuxtLink
          class="co-btn"
          :to="`/company/${props.company.id}`"
          :aria-label="`Lihat profil ${props.company.company_name}`"
        >
          Lihat Perusahaan
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </NuxtLink>
      </div>
    </article>
  </li>
</template>

<style scoped>
.co-item {
  list-style: none;
  animation: co-rise 0.5s ease both;
}

@keyframes co-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.co-card {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) 216px;
  align-items: center;
  gap: 28px;
  padding: 22px 28px 22px 22px;
  background: #fff;
  border: 1px solid var(--co-line, #e1ecee);
  border-radius: 24px;
  box-shadow:
    0 1px 2px rgba(12, 43, 54, 0.04),
    0 14px 30px -22px rgba(12, 43, 54, 0.28);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    border-color 0.25s ease;
}

.co-card:hover {
  transform: translateY(-3px);
  border-color: rgba(0, 191, 203, 0.45);
  box-shadow:
    0 1px 2px rgba(12, 43, 54, 0.04),
    0 24px 40px -24px rgba(7, 124, 135, 0.45);
}

.co-logo {
  width: 112px;
  height: 112px;
  display: grid;
  place-items: center;
  padding: 12px;
  background: #fff;
  border: 1px solid var(--co-line, #e1ecee);
  border-radius: 20px;
}

.co-logo img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 10px;
}

.co-body {
  min-width: 0;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.co-name {
  margin: 0 0 8px;
  font-size: clamp(20px, 2.2vw, 24px);
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: var(--co-ink, #0c2b36);
}

:deep(.co-name mark),
:deep(.co-desc mark) {
  background: rgba(0, 191, 203, 0.26);
  color: inherit;
  border-radius: 4px;
  padding: 0 2px;
}

.co-desc {
  margin: 0;
  min-height: 3.4em;
  font-size: 15.5px;
  line-height: 1.7;
  color: var(--co-text, #4b6169);
  display: -webkit-box;
  line-clamp: 3;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.co-desc.is-open {
  display: block;
  line-clamp: unset;
  -webkit-line-clamp: unset;
  overflow: visible;
}

.co-more {
  align-self: flex-start;
  margin-top: 6px;
  padding: 4px 0;
  border: 0;
  background: none;
  font-weight: 700;
  font-size: 14px;
  line-height: 1.2;
  color: var(--co-teal-dark, #077c87);
  cursor: pointer;
}

.co-more:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.co-more:focus-visible {
  outline: 3px solid var(--co-teal, #00bfcb);
  outline-offset: 2px;
  border-radius: 4px;
}

.co-side {
  display: grid;
  gap: 14px;
  justify-items: stretch;
  padding-left: 28px;
  border-left: 1px solid var(--co-line, #e1ecee);
  align-self: stretch;
  align-content: center;
}

.co-jobs {
  display: grid;
  gap: 2px;
}

.co-jobs b {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  font-weight: 800;
  color: var(--co-ink, #0c2b36);
}

.co-jobs b::before {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #c6d2d6;
}

.co-jobs.is-active b::before {
  background: var(--co-teal, #00bfcb);
  box-shadow: 0 0 0 4px rgba(0, 191, 203, 0.22);
}

.co-jobs.is-active b {
  color: var(--co-teal-dark, #077c87);
}

.co-jobs small {
  font-size: 13px;
  font-weight: 500;
  color: var(--co-muted, #7a8c93);
  padding-left: 18px;
}

.co-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 18px;
  border-radius: 999px;
  border: 1.5px solid var(--co-teal-dark, #077c87);
  color: var(--co-teal-dark, #077c87);
  background: transparent;
  font-weight: 700;
  font-size: 14px;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.co-btn svg {
  width: 17px;
  height: 17px;
  transition: transform 0.2s ease;
}

.co-card:hover .co-btn,
.co-btn:hover {
  background: var(--co-teal-dark, #077c87);
  color: #fff;
}

.co-btn:hover svg {
  transform: translateX(3px);
}

.co-btn:focus-visible {
  outline: 3px solid var(--co-teal, #00bfcb);
  outline-offset: 3px;
}

/* Tablet */
@media (max-width: 859px) {
  .co-card {
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 20px 22px;
    padding: 20px;
    align-items: start;
  }
  .co-logo {
    width: 96px;
    height: 96px;
  }
  .co-side {
    grid-column: 1 / -1;
    grid-template-columns: 1fr auto;
    align-items: center;
    padding: 16px 0 0;
    border-left: 0;
    border-top: 1px solid var(--co-line, #e1ecee);
  }
  .co-body {
    justify-content: flex-start;
  }
}

/* Ponsel */
@media (max-width: 559px) {
  .co-card {
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 16px;
    padding: 16px;
    border-radius: 20px;
  }
  .co-logo {
    width: 72px;
    height: 72px;
    padding: 8px;
    border-radius: 16px;
  }
  .co-side {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .co-btn {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .co-item {
    animation: none;
  }
  .co-card,
  .co-btn,
  .co-btn svg {
    transition: none;
  }
}
</style>
