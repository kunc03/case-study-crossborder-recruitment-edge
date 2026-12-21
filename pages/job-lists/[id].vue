<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useCompanyJobDetail } from '~/composables/useCompanyJobDetail';
import { getImageUrl } from '~/composables/useSupabase';
import { PAGE } from '~/types/auth';

// Ported 1:1 from kb-employer pages/company-jobs/[id]/detail.vue — markup and
// styles are kept identical so both apps render the same page.

definePageMeta({
  layout: 'default',
});

const route = useRoute();
const { t } = useI18n();
const jobId = computed(() => route.params.id as string);

const { data: job, isLoading, isNotFound, getJobDetail } = useCompanyJobDetail();

useHead({
  title: () => (job.value?.title ? `${job.value.title} - Kakehashi` : 'Kakehashi'),
});

// Formatting Currency (JPY)
function formatCurrency(start: number | null, end: number | null): string {
  const formatter = new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  });

  if (start !== null && end !== null) {
    return `${formatter.format(start)} ~ ${formatter.format(end)}`;
  }
  if (start !== null) {
    return formatter.format(start);
  }
  if (end !== null) {
    return formatter.format(end);
  }
  return '-';
}

// Formatting Working Hours (Support array of multiple shifts or fallback to start & end)
function formatWorkingHours(hours?: string[] | null, start?: string | null, end?: string | null): string[] {
  if (hours && hours.length > 0) {
    return hours;
  }
  if (start && end) {
    const cleanStart = start.slice(0, 5);
    const cleanEnd = end.slice(0, 5);
    return [`${cleanStart} - ${cleanEnd}`];
  }
  return ['-'];
}

const locationText = computed(() => {
  if (!job.value) return '';
  return [job.value.prefecture, job.value.city].filter(Boolean).join(' ') || '-';
});

// Dynamic WYSIWYG Sections with localized fallback labels
const jobSections = computed(() => {
  if (!job.value) return [];

  return [
    {
      key: 'what_we_do',
      label: job.value.label_field_what_we_do || t('job_lists_detail.sections.what_we_do'),
      content: job.value.what_we_do,
    },
    {
      key: 'why_we_do',
      label: job.value.label_field_why_we_do || t('job_lists_detail.sections.why_we_do'),
      content: job.value.why_we_do,
    },
    {
      key: 'how_we_do',
      label: job.value.label_field_how_we_do || t('job_lists_detail.sections.how_we_do'),
      content: job.value.how_we_do,
    },
    {
      key: 'a_new_team_member',
      label: job.value.label_field_a_new_team_member || t('job_lists_detail.sections.a_new_team_member'),
      content: job.value.a_new_team_member,
    },
  ].filter((section) => Boolean(section.content));
});

// Sanitization hook for XSS prevention (ready to integrate with DOMPurify)
function sanitizeHtml(rawHtml: string | null): string {
  if (!rawHtml) return '';
  return rawHtml;
}

// Apply Flow Steps (1 to 6 with i18n support)
const applySteps = computed(() => [
  {
    step: 1,
    title: t('job_lists_detail.steps.step1_title'),
    desc: t('job_lists_detail.steps.step1_desc'),
  },
  {
    step: 2,
    title: t('job_lists_detail.steps.step2_title'),
    desc: t('job_lists_detail.steps.step2_desc'),
  },
  {
    step: 3,
    title: t('job_lists_detail.steps.step3_title'),
    desc: t('job_lists_detail.steps.step3_desc'),
  },
  {
    step: 4,
    title: t('job_lists_detail.steps.step4_title'),
    desc: t('job_lists_detail.steps.step4_desc'),
  },
  {
    step: 5,
    title: t('job_lists_detail.steps.step5_title'),
    desc: t('job_lists_detail.steps.step5_desc'),
  },
  {
    step: 6,
    title: t('job_lists_detail.steps.step6_title'),
    desc: t('job_lists_detail.steps.step6_desc'),
  },
]);

// kb-candidate has no application flow for `company_jobs` yet: require login, then
// show a notice. Replace with the real apply route once it exists.
const authStore = useAuthStore();
const { isAuthenticated } = storeToRefs(authStore);
const showApplyNotice = ref(false);

function handleApply() {
  if (!job.value?.id) return;
  if (!isAuthenticated.value) {
    if (window.innerWidth < 1024) {
      navigateTo('/login');
    } else {
      authStore.showModal(PAGE.LOGIN);
    }
    return;
  }
  showApplyNotice.value = true;
}

// Bookmark state
const isBookmarked = ref(false);
function toggleBookmark() {
  isBookmarked.value = !isBookmarked.value;
}

// Resolved company logo URL with getImageUrl helper
const companyLogoUrl = computed(() => {
  return job.value?.company?.logo ? getImageUrl(job.value.company.logo) : '';
});

// Resolved banner image URL with getImageUrl helper
const bannerImageUrl = computed(() => {
  return job.value?.image_banner ? getImageUrl(job.value.image_banner) : '';
});

// Google Maps directions / open URL
const googleMapsTargetUrl = computed(() => {
  if (!job.value?.company) return '#';
  if (job.value.company.map_url) {
    return job.value.company.map_url;
  }
  const query = encodeURIComponent(
    job.value.company.address_detail || job.value.company.location || job.value.company.name || '',
  );
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
});

// Google Maps iframe embed src
const googleMapsEmbedSrc = computed(() => {
  if (!job.value?.company) return '';
  const query = encodeURIComponent(
    job.value.company.address_detail || job.value.company.location || job.value.company.name || '',
  );
  return `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
});

onMounted(async () => {
  if (jobId.value) {
    // Public portal: only published jobs (no draft/pending preview).
    await getJobDetail(jobId.value);
  } else {
    isNotFound.value = true;
  }
});
</script>

<template>
  <div class="job-detail-page kb-employer-scope">
    <!-- State Loading -->
    <div v-if="isLoading" class="state-wrapper">
      <div class="skeleton-loader">
        <p>{{ $t('job_lists_detail.loading') }}</p>
      </div>
    </div>

    <!-- State 404 / Gatekeeping -->
    <div v-else-if="isNotFound" class="state-wrapper not-found-wrapper">
      <h1 class="error-code">{{ $t('job_lists_detail.not_found_code') }}</h1>
      <h2 class="error-title">{{ $t('job_lists_detail.not_found_title') }}</h2>
      <p class="error-desc">
        {{ $t('job_lists_detail.not_found_desc') }}
      </p>
    </div>

    <!-- State Success -->
    <div v-else-if="job" class="job-page-content">
      <!-- 1. Single Column Header Section (Full Container Width: Meta, Title, Banner) -->
      <header class="job-header-section">
        <div class="header-inner">
          <!-- Meta Tags (Location, Job Type, Recommended Badge) -->
          <div class="meta-tags">
            <span v-if="locationText" class="tag location-tag">
              <i class="pi pi-map-marker tag-icon"></i>
              {{ locationText }}
            </span>
            <span v-if="job.job_type" class="tag job-type-tag">
              <i class="pi pi-briefcase tag-icon"></i>
              {{ job.job_type }}
            </span>
            <span v-if="job.recommended" class="badge-recommended">
              {{ $t('job_lists_detail.recommended') }}
            </span>
          </div>

          <!-- Job Title (H1) -->
          <h1 class="job-title">{{ job.title }}</h1>

          <!-- Company Short Info in Header -->
          <div v-if="job.company.name" class="header-company-info">
            <img v-if="companyLogoUrl" :src="companyLogoUrl" :alt="job.company.name" class="header-company-logo" />
            <span class="header-company-name">{{ job.company.name }}</span>
          </div>

          <!-- Image Banner -->
          <div class="banner-wrapper">
            <img v-if="bannerImageUrl" :src="bannerImageUrl" :alt="job.title" class="banner-image" />
            <div v-else class="banner-placeholder">
              <span>{{ $t('job_lists_detail.no_image') }}</span>
            </div>
          </div>
        </div>
      </header>

      <!-- 2. Two-Column Body Section: Left (Key Info & Content) & Right (Sticky Sidebar) -->
      <div class="job-container">
        <!-- Kolom Kiri: Main Content -->
        <main class="main-content">
          <!-- Job Key Information List -->
          <div class="key-info-grid">
            <div class="info-item">
              <span class="info-label">{{ $t('job_lists_detail.salary') }}</span>
              <span class="info-value">{{ formatCurrency(job.salary_start, job.salary_end) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">{{ $t('job_lists_detail.working_hours') }}</span>
              <div class="info-value flex flex-col gap-0.5">
                <span
                  v-for="(shift, idx) in formatWorkingHours(
                    job.working_hours,
                    job.working_hour_start,
                    job.working_hour_end,
                  )"
                  :key="idx"
                >
                  {{ shift }}
                </span>
              </div>
            </div>
            <div class="info-item">
              <span class="info-label">{{ $t('job_lists_detail.holidays') }}</span>
              <span class="info-value">
                {{ job.holiday_count ? `${job.holiday_count} ${$t('job_lists_detail.day_unit')}` : '-' }}
              </span>
            </div>
          </div>

          <!-- WYSIWYG Description Sections -->
          <div class="job-descriptions">
            <article v-for="section in jobSections" :key="section.key" class="description-section">
              <h2 class="section-heading">{{ section.label }}</h2>
              <!-- eslint-disable-next-line vue/no-v-html -->
              <div class="job-wysiwyg" v-html="sanitizeHtml(section.content)"></div>
            </article>
          </div>

          <!-- Candidate Requirements Section -->
          <div class="requirements-section">
            <h2 class="section-heading">{{ $t('job_lists_detail.requirements_title') }}</h2>

            <div class="requirements-list">
              <div class="requirement-item">
                <h3 class="requirement-label">{{ $t('job_lists_detail.required_qualifications') }}</h3>
                <p class="requirement-value">{{ job.required_qualifications || '-' }}</p>
              </div>

              <div class="requirement-item">
                <h3 class="requirement-label">{{ $t('job_lists_detail.expected_japanese_level') }}</h3>
                <p class="requirement-value">{{ job.expected_japanese_level || '-' }}</p>
              </div>

              <div class="requirement-item">
                <h3 class="requirement-label">{{ $t('job_lists_detail.expected_candidate') }}</h3>
                <p class="requirement-value">{{ job.expected_candidate || '-' }}</p>
              </div>
            </div>
          </div>
        </main>

        <!-- Kolom Kanan: Sticky Sidebar -->
        <aside class="sidebar-content">
          <!-- Main Apply CTA Button Card -->
          <div class="sidebar-card action-card">
            <button class="btn-apply" @click="handleApply">
              {{ $t('job_lists_detail.apply_button') }}
            </button>
            <p v-if="showApplyNotice" class="apply-notice">{{ $t('job_lists_detail.apply_coming_soon') }}</p>
          </div>

          <!-- Apply Flow Steps Card -->
          <div class="sidebar-card apply-flow-card">
            <h3 class="sidebar-card-title">{{ $t('job_lists_detail.apply_steps_title') }}</h3>
            <ol class="step-timeline">
              <li v-for="step in applySteps" :key="step.step" class="timeline-item">
                <div class="step-indicator">
                  <span class="step-number" :class="{ active: step.step === 1 }">{{ step.step }}</span>
                  <div v-if="step.step < applySteps.length" class="step-line"></div>
                </div>
                <div class="step-details">
                  <h4 class="step-title">{{ step.title }}</h4>
                  <p class="step-desc">{{ step.desc }}</p>
                </div>
              </li>
            </ol>
          </div>

          <!-- Company Information Card (Detailed with Map) -->
          <div class="sidebar-card company-card">
            <h3 class="sidebar-card-title">{{ $t('job_lists_detail.company_info_title') }}</h3>
            <div class="company-profile-header">
              <div class="company-logo-wrapper">
                <img v-if="companyLogoUrl" :src="companyLogoUrl" :alt="job.company.name" class="company-logo" />
                <div v-else class="company-logo-placeholder">
                  <i class="pi pi-building"></i>
                </div>
              </div>
              <h4 class="company-name">{{ job.company.name }}</h4>
            </div>

            <div class="company-meta-list">
              <!-- 1. Website Link -->
              <div v-if="job.company.website_url" class="company-meta-item">
                <i class="pi pi-link company-meta-icon"></i>
                <a :href="job.company.website_url" target="_blank" rel="noopener noreferrer" class="company-link">
                  {{ job.company.website_url }}
                </a>
              </div>

              <!-- 2. Established Date -->
              <div v-if="job.company.established_date" class="company-meta-item">
                <i class="pi pi-flag company-meta-icon"></i>
                <span>{{ job.company.established_date }}</span>
              </div>

              <!-- 3. Employee Count -->
              <div v-if="job.company.employee_count" class="company-meta-item">
                <i class="pi pi-users company-meta-icon"></i>
                <span>{{ job.company.employee_count }}</span>
              </div>

              <!-- 4. Tagline / Features -->
              <div v-if="job.company.tagline" class="company-meta-item">
                <i class="pi pi-star company-meta-icon"></i>
                <span>{{ job.company.tagline }}</span>
              </div>

              <!-- 5. Full Address Detail -->
              <div v-if="job.company.address_detail || job.company.location" class="company-meta-item">
                <i class="pi pi-map-marker company-meta-icon"></i>
                <span>{{ job.company.address_detail || job.company.location }}</span>
              </div>
            </div>

            <!-- Google Maps Embed Container -->
            <div v-if="googleMapsEmbedSrc" class="company-map-container">
              <div class="map-iframe-wrapper">
                <iframe
                  :src="googleMapsEmbedSrc"
                  class="company-map-iframe"
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                  :title="$t('job_lists_detail.map_title')"
                ></iframe>
                <a :href="googleMapsTargetUrl" target="_blank" rel="noopener noreferrer" class="btn-open-maps">
                  <span>{{ $t('job_lists_detail.open_in_maps') }}</span>
                  <i class="pi pi-external-link"></i>
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <!-- 3. Floating Bottom CTA Bar -->
      <aside class="floating-cta-bar">
        <div class="floating-cta-inner">
          <!-- Left: Member Avatars & Appeal Message -->
          <div class="floating-left">
            <div class="floating-text-group">
              <span class="floating-company-label">
                {{ job.company.name }}{{ $t('job_lists_detail.floating_invite_suffix') }}
              </span>
              <p class="floating-appeal-text">
                {{ $t('job_lists_detail.floating_appeal_text') }}
              </p>
            </div>
          </div>

          <!-- Right: Bookmark & CTA Apply Button -->
          <div class="floating-right">
            <button
              class="btn-bookmark"
              :class="{ bookmarked: isBookmarked }"
              :title="$t('job_lists_detail.bookmark_title')"
              :aria-label="$t('job_lists_detail.bookmark_title')"
              @click="toggleBookmark"
            >
              <i :class="isBookmarked ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'"></i>
            </button>
            <button class="btn-floating-apply" @click="handleApply">
              {{ $t('job_lists_detail.apply_button') }}
            </button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.job-detail-page {
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;
  background-color: #ffffff;
  padding-bottom: 5rem;
}

.job-page-content {
  width: 100%;
}

.state-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  text-align: center;
}

.not-found-wrapper .error-code {
  font-size: 4rem;
  margin: 0;
  color: #64748b;
}

.not-found-wrapper .error-title {
  font-size: 1.5rem;
  margin: 0.5rem 0;
}

.not-found-wrapper .error-desc {
  color: #94a3b8;
  max-width: 420px;
}

/* 1. Header Section (Single Column, Full Container Width) */
.job-header-section {
  width: 100%;
  background-color: #ffffff;
  padding: 2.5rem 1rem 1rem 1rem;
}

.header-inner {
  max-width: 1200px;
  margin: 0 auto;
}

.meta-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.tag {
  display: inline-flex;
  align-items: center;
  font-size: 0.875rem;
  color: #475569;
  gap: 0.35rem;
}

.tag-icon {
  font-size: 0.875rem;
  color: #64748b;
}

.badge-recommended {
  background-color: #ef4444;
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  letter-spacing: 0.025em;
}

.job-title {
  font-size: 1.75rem;
  font-weight: 800;
  color: #0f172a;
  margin: 0 0 1rem 0;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

@media (min-width: 768px) {
  .job-title {
    font-size: 2.25rem;
  }
}

.header-company-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.5rem;
}

.header-company-logo {
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  object-fit: contain;
  border: 1px solid #e2e8f0;
}

.header-company-name {
  font-size: 0.95rem;
  color: #475569;
  font-weight: 600;
}

.banner-wrapper {
  width: 100%;
  height: 340px;
  border-radius: 0.75rem;
  overflow: hidden;
  background-color: #f1f5f9;
}

@media (min-width: 768px) {
  .banner-wrapper {
    height: 480px;
  }
}

@media (min-width: 1200px) {
  .banner-wrapper {
    height: 540px;
  }
}

.banner-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.banner-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  font-size: 0.95rem;
}

/* 2. Body Grid Section (2-Column Grid) */
.job-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.5rem;
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem 5rem 1rem;
  align-items: start;
}

@media (min-width: 1024px) {
  .job-container {
    grid-template-columns: 7fr 3fr;
  }
}

/* Main Content Column */
.main-content {
  min-width: 0;
}

.key-info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  background-color: #f8fafc;
  border-radius: 0.75rem;
  padding: 1.25rem 1.5rem;
  margin-bottom: 3rem;
  border: 1px solid #f1f5f9;
}

@media (min-width: 640px) {
  .key-info-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.info-label {
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
}

.info-value {
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}

/* WYSIWYG & Description Sections */
.job-descriptions {
  display: flex;
  flex-direction: column;
  gap: 3rem;
  margin-bottom: 3rem;
}

.description-section {
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 2.5rem;
}

.description-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.section-heading {
  font-size: 1.45rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 1.25rem;
  letter-spacing: -0.01em;
}

/* Deep styling for WYSIWYG rendered HTML */
.job-wysiwyg :deep(h1),
.job-wysiwyg :deep(h2),
.job-wysiwyg :deep(h3),
.job-wysiwyg :deep(h4) {
  color: #0f172a;
  font-weight: 700;
  margin-top: 1.5rem;
  margin-bottom: 0.6rem;
}

.job-wysiwyg :deep(h1) {
  font-size: 1.3rem;
}
.job-wysiwyg :deep(h2) {
  font-size: 1.2rem;
}
.job-wysiwyg :deep(h3) {
  font-size: 1.1rem;
}

.job-wysiwyg :deep(p) {
  font-size: 1rem;
  line-height: 1.85;
  color: #334155;
  margin-bottom: 1rem;
}

.job-wysiwyg :deep(ul),
.job-wysiwyg :deep(ol) {
  margin-left: 1.5rem;
  margin-bottom: 1.25rem;
  color: #334155;
  font-size: 1rem;
  line-height: 1.8;
}

.job-wysiwyg :deep(ul) {
  list-style-type: disc;
}

.job-wysiwyg :deep(ol) {
  list-style-type: decimal;
}

.job-wysiwyg :deep(li) {
  margin-bottom: 0.4rem;
}

.job-wysiwyg :deep(strong) {
  font-weight: 700;
  color: #0f172a;
}

.job-wysiwyg :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 0.75rem;
  margin: 1.5rem 0;
  display: block;
}

/* Requirements Section */
.requirements-section {
  border-top: 2px solid #f1f5f9;
  padding-top: 2.5rem;
}

.requirements-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-top: 1.25rem;
}

.requirement-item {
  background-color: #f8fafc;
  border-radius: 0.75rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid #f1f5f9;
}

.requirement-label {
  font-size: 0.875rem;
  font-weight: 700;
  color: #475569;
  margin: 0 0 0.5rem 0;
}

.requirement-value {
  font-size: 0.95rem;
  color: #1e293b;
  line-height: 1.7;
  margin: 0;
  white-space: pre-wrap;
}

/* Sticky Sidebar Styling */
.sidebar-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

@media (min-width: 1024px) {
  .sidebar-content {
    position: sticky;
    top: 2rem;
    align-self: flex-start;
    z-index: 10;
  }
}

.sidebar-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.sidebar-card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 1.25rem 0;
}

/* Apply CTA Button */
.action-card {
  padding: 1rem;
}

.btn-apply {
  width: 100%;
  padding: 0.95rem 1.5rem;
  background: linear-gradient(135deg, #00a4e4 0%, #0088cc 100%);
  color: #ffffff;
  font-size: 1.05rem;
  font-weight: 700;
  border: none;
  border-radius: 9999px;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  box-shadow: 0 4px 14px rgba(0, 164, 228, 0.35);
}

.btn-apply:hover {
  background: linear-gradient(135deg, #0094ce 0%, #0077b3 100%);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(0, 164, 228, 0.45);
}

.btn-apply:active {
  transform: translateY(0);
}

/* Apply Flow Steps Timeline */
.step-timeline {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
}

.timeline-item {
  display: flex;
  gap: 0.875rem;
  position: relative;
}

.step-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.step-number {
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  background-color: #cbd5e1;
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.step-number.active {
  background-color: #00a4e4;
  color: #ffffff;
}

.step-line {
  width: 2px;
  flex-grow: 1;
  background-color: #e2e8f0;
  margin: 0.25rem 0;
  min-height: 1.5rem;
}

.step-details {
  padding-bottom: 1.25rem;
}

.step-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 0.2rem 0;
}

.step-desc {
  font-size: 0.8rem;
  color: #64748b;
  margin: 0;
  line-height: 1.4;
}

/* Company Profile Card */
.company-profile-header {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin-bottom: 1.25rem;
}

.company-logo-wrapper {
  width: 3.25rem;
  height: 3.25rem;
  border-radius: 9999px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  flex-shrink: 0;
  background-color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.company-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.company-logo-placeholder {
  color: #94a3b8;
  font-size: 1.25rem;
}

.company-name {
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  line-height: 1.35;
}

.company-meta-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  border-top: 1px solid #f1f5f9;
  padding-top: 1rem;
}

.company-meta-item {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  font-size: 0.875rem;
  color: #334155;
  line-height: 1.45;
}

.company-meta-icon {
  font-size: 0.95rem;
  color: #64748b;
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.company-link {
  color: #0284c7;
  text-decoration: underline;
  word-break: break-all;
  transition: color 0.15s ease;
}

.company-link:hover {
  color: #0369a1;
}

/* Google Maps Container */
.company-map-container {
  margin-top: 1.25rem;
  border-top: 1px solid #f1f5f9;
  padding-top: 1.25rem;
}

.map-iframe-wrapper {
  position: relative;
  width: 100%;
  height: 220px;
  border-radius: 0.5rem;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.company-map-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.btn-open-maps {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background-color: #ffffff;
  color: #0284c7;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.35rem 0.6rem;
  border-radius: 0.35rem;
  text-decoration: none;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  transition: background-color 0.15s ease;
}

.btn-open-maps:hover {
  background-color: #f8fafc;
}

/* 3. Floating Bottom CTA Bar */
.floating-cta-bar {
  position: fixed;
  bottom: 1.25rem;
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 2rem);
  max-width: 960px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow:
    0 10px 30px rgba(15, 23, 42, 0.12),
    0 2px 8px rgba(15, 23, 42, 0.06);
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 9999px;
  padding: 0.65rem 1rem 0.65rem 1.25rem;
  z-index: 999;
  box-sizing: border-box;
  animation: floatSlideUp 0.3s ease-out;
}

@keyframes floatSlideUp {
  from {
    opacity: 0;
    transform: translate(-50%, 20px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.floating-cta-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  width: 100%;
}

.floating-left {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}

.floating-text-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.floating-company-label {
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.floating-appeal-text {
  font-size: 0.875rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.floating-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.btn-bookmark {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 1.05rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.btn-bookmark:hover {
  background-color: #f8fafc;
  color: #0f172a;
  border-color: #cbd5e1;
}

.btn-bookmark.bookmarked {
  color: #00a4e4;
  background-color: #f0f9ff;
  border-color: #bae6fd;
}

.btn-floating-apply {
  padding: 0.65rem 1.4rem;
  background: linear-gradient(135deg, #00a4e4 0%, #0088cc 100%);
  color: #ffffff;
  font-size: 0.95rem;
  font-weight: 700;
  border: none;
  border-radius: 9999px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease-in-out;
  box-shadow: 0 4px 12px rgba(0, 164, 228, 0.35);
}

.btn-floating-apply:hover {
  background: linear-gradient(135deg, #0094ce 0%, #0077b3 100%);
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0, 164, 228, 0.45);
}

.btn-floating-apply:active {
  transform: translateY(0);
}

@media (max-width: 768px) {
  .floating-company-label {
    display: none;
  }
  .floating-appeal-text {
    font-size: 0.8rem;
  }
  .floating-cta-bar {
    border-radius: 0.75rem;
    padding: 0.65rem 0.85rem;
  }
}

/* kb-candidate only: notice shown after clicking Apply (no apply flow yet). */
.apply-notice {
  margin-top: 0.75rem;
  font-size: 0.8rem;
  color: #64748b;
  text-align: center;
  line-height: 1.5;
}
</style>
