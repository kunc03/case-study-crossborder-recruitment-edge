<script setup lang="ts">
// Step keys matching database status
type StepKey =
  | 'apply'
  | 'hr_interview'
  | 'user_interview'
  | 'price_offering'
  | 'document_preparation'
  | 'document_review'
  | 'document_rejected'
  | 'goto_japan';

// Rejected status types
type RejectedStatus =
  | 'review_rejected'
  | 'hr_interview_rejected'
  | 'user_interview_rejected'
  | 'document_rejected'
  | null;

interface Props {
  currentStep?: StepKey;
  rejectedStatus?: RejectedStatus;
  adminNote?: string | null;
}

const props = withDefaults(defineProps<Props>(), {
  currentStep: 'apply',
  rejectedStatus: null,
  adminNote: null,
});

const { t } = useI18n();

// Linear steps: Apply → HR Interview → User Interview → Price Offering → Document Preparation → Go to Japan
const steps = computed<{ id: StepKey; label: string }[]>(() => [
  { id: 'apply', label: t('apply_job.progress.apply') },
  { id: 'hr_interview', label: t('apply_job.progress.hr_interview') },
  { id: 'user_interview', label: t('apply_job.progress.user_interview') },
  { id: 'price_offering', label: t('apply_job.progress.price_offering') },
  { id: 'document_preparation', label: t('apply_job.progress.document_preparation') },
  { id: 'goto_japan', label: t('apply_job.progress.go_to_japan') },
]);

// Get step index from StepKey
const getStepIndex = (stepId: StepKey): number => {
  // document_review and document_rejected map to document_preparation
  if (stepId === 'document_review' || stepId === 'document_rejected') {
    return steps.value.findIndex((s) => s.id === 'document_preparation');
  }
  return steps.value.findIndex((s) => s.id === stepId);
};

// Current step index
const currentStepIndex = computed(() => getStepIndex(props.currentStep));

// Step state helpers
const isStepCompleted = (index: number): boolean => {
  if (props.currentStep === 'goto_japan' && index === currentStepIndex.value) {
    return true;
  }
  return index < currentStepIndex.value;
};

const isStepActive = (index: number): boolean => {
  return index === currentStepIndex.value && !isStepRejected(index);
};

const isStepPending = (index: number): boolean => {
  if (props.rejectedStatus) return false;
  return index > currentStepIndex.value;
};

// Check if a step is rejected based on rejectedStatus prop
const isStepRejected = (index: number): boolean => {
  const step = steps.value[index];
  if (!props.rejectedStatus) return false;

  // review_rejected → apply (index 0) — rejected at review stage
  if (props.rejectedStatus === 'review_rejected' && step?.id === 'apply') {
    return true;
  }

  // hr_interview_rejected → hr_interview (index 1)
  if (props.rejectedStatus === 'hr_interview_rejected' && step?.id === 'hr_interview') {
    return true;
  }

  // user_interview_rejected → user_interview (index 2)
  if (props.rejectedStatus === 'user_interview_rejected' && step?.id === 'user_interview') {
    return true;
  }

  // document_rejected → document_preparation (index 4)
  if (props.rejectedStatus === 'document_rejected' && step?.id === 'document_preparation') {
    return true;
  }

  return false;
};

const getStepLabel = (step: { id: StepKey; label: string }, index: number): string => {
  if (isStepRejected(index)) {
    return `${step.label} (${t('applied_job.card.status.review_rejected') || 'Rejected'})`;
  }
  return step.label;
};
</script>

<template>
  <div class="progress-map-wrapper">
    <div class="progress-map">
      <!-- Steps Grid -->
      <div class="steps-grid">
        <template v-for="(step, index) in steps" :key="step.id">
          <div
            class="step-cell"
            :class="{
              completed: isStepCompleted(index),
              active: isStepActive(index),
              pending: isStepPending(index),
              rejected: isStepRejected(index),
              'is-first': index === 0,
              'is-last': index === steps.length - 1,
            }"
            :style="`--step-index: ${index}`"
          >
            <!-- Line container (Desktop only) -->
            <div v-if="index < steps.length - 1" class="step-line hidden md:block"></div>

            <!-- Vertical line (Mobile only) -->
            <div
              v-if="index < steps.length - 1"
              class="mobile-step-line md:hidden"
              :class="{ completed: isStepCompleted(index + 1) }"
            ></div>

            <!-- Dot -->
            <div
              class="dot"
              :class="{
                filled: isStepActive(index) && !isStepCompleted(index),
                completed: isStepCompleted(index),
                rejected: isStepRejected(index),
              }"
            >
              <svg
                v-if="isStepRejected(index)"
                class="reject-icon"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <svg
                v-else-if="isStepCompleted(index)"
                class="check-icon"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <!-- Label -->
            <div class="step-label">
              <span>{{ getStepLabel(step, index) }}</span>
            </div>

            <!-- Mobile Active Content (nested for vertical layout) -->
            <div
              v-if="isStepActive(index) || (isStepRejected(index) && currentStepIndex === index)"
              class="step-content-mobile md:hidden"
            >
              <!-- Rejected Feedback Note (Mobile) -->
              <div
                v-if="isStepRejected(index) && adminNote?.trim()"
                class="mb-4 rounded-xl border border-red-200 bg-red-50/80 p-4 text-left shadow-xs"
              >
                <div class="flex items-start gap-2.5">
                  <svg
                    class="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p class="text-xs font-bold tracking-wider text-red-900 uppercase">Catatan Admin / Feedback</p>
                    <p class="mt-1 text-sm whitespace-pre-line text-red-800">{{ adminNote }}</p>
                  </div>
                </div>
              </div>

              <slot :name="step.id"></slot>
            </div>
          </div>
        </template>

        <!-- Desktop Active Content (Full width row below) -->
        <div class="step-content-desktop hidden md:block">
          <!-- Rejected Feedback Note (Desktop) -->
          <div
            v-if="rejectedStatus && adminNote?.trim()"
            class="mx-auto mb-6 max-w-[720px] rounded-2xl border border-red-200 bg-red-50/90 p-5 shadow-xs"
          >
            <div class="flex items-start gap-3">
              <div class="mt-0.5 rounded-full bg-red-100 p-1.5 text-red-600">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div class="flex-1 text-left">
                <h4 class="text-sm font-bold tracking-wider text-red-900 uppercase">Catatan Admin / Feedback</h4>
                <p class="mt-1 text-sm leading-relaxed whitespace-pre-line text-red-800">{{ adminNote }}</p>
              </div>
            </div>
          </div>

          <div v-for="(step, index) in steps" :key="'content-' + step.id">
            <div v-if="isStepActive(index) || (isStepRejected(index) && currentStepIndex === index)">
              <slot :name="step.id"></slot>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.progress-map-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
}

.progress-map {
  width: 100%;
  max-width: 1200px;
  padding: 40px 10px;
  background: transparent;
  border-radius: 0;
  box-shadow: none;
}

/* ========== GRID LAYOUT ========== */
.steps-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  position: relative;
  row-gap: 24px;
}

.step-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 2;
}

/* ========== DOTS ========== */
.dot {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: hsl(210, 20%, 95%);
  border: 2px solid hsl(210, 20%, 90%);
  position: relative;
  z-index: 3;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.dot.filled {
  background-color: hsl(220, 30%, 20%);
  border-color: hsl(220, 30%, 20%);
  box-shadow: 0 0 0 4px hsla(220, 30%, 20%, 0.1);
}

.dot.filled::after {
  content: '';
  width: 8px;
  height: 8px;
  background-color: #fff;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(0.9);
    opacity: 0.8;
  }
  50% {
    transform: scale(1.1);
    opacity: 1;
  }
  100% {
    transform: scale(0.9);
    opacity: 0.8;
  }
}

.dot.completed {
  background-color: hsl(82, 100%, 35%);
  border-color: hsl(82, 100%, 35%);
  width: 32px;
  height: 32px;
}

.dot.rejected {
  background-color: hsl(0, 84%, 60%);
  border-color: hsl(0, 84%, 60%);
}

.check-icon,
.reject-icon {
  width: 18px;
  height: 18px;
  color: #fff;
}

/* ========== LINES (Desktop) ========== */
.step-line {
  position: absolute;
  top: 16px; /* Center of 32px dot */
  left: 50%;
  width: 100%;
  height: 2px;
  background-color: hsl(210, 20%, 90%);
  z-index: 1;
}

.step-cell.completed .step-line {
  background-color: hsl(82, 100%, 35%);
}

/* ========== LABELS ========== */
.step-label {
  margin-top: 16px;
  text-align: center;
  width: 100%;
  padding: 0 4px;
}

.step-label span {
  font-size: 12px;
  color: hsl(215, 15%, 60%);
  font-weight: 500;
  display: block;
  transition: color 0.3s ease;
  line-height: 1.4;
}

.step-cell.active .step-label span,
.step-cell.completed .step-label span {
  color: hsl(220, 30%, 20%);
  font-weight: 700;
}

.step-cell.rejected .step-label span {
  color: hsl(0, 84%, 60%);
  font-weight: 700;
}

/* ========== CONTENT AREAS ========== */
.step-content-desktop {
  grid-column: 1 / -1; /* Span all columns */
  width: 100%;
  margin-top: 10px;
  padding-top: 30px;
}

/* ========== MOBILE VERTICAL LAYOUT ========== */
@media (max-width: 768px) {
  .progress-map {
    padding: 20px 0;
  }

  .steps-grid {
    display: flex;
    flex-direction: column;
    gap: 0;
    padding-left: 10px;
    position: relative;
  }

  .step-cell {
    flex-direction: row;
    align-items: flex-start;
    padding: 20px 0;
    width: 100%;
    min-height: auto;
    flex-wrap: wrap;
    position: relative;
  }

  /* Robust vertical line logic per cell */
  .mobile-step-line {
    position: absolute;
    top: 32px; /* Center of 24px dot (20px padding + 12px radius) */
    left: 11px; /* Correct center alignment relative to cell: (Dot 24/2) - (Line 2/2) = 11px */
    bottom: -20px;
    width: 2px;
    background-color: hsl(210, 20%, 90%);
    z-index: 1;
  }

  .mobile-step-line.completed {
    background-color: hsl(82, 100%, 35%);
  }

  .dot {
    margin-right: 16px;
    width: 24px;
    height: 24px;
    margin-top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .dot.completed,
  .dot.rejected {
    width: 24px;
    height: 24px;
  }

  .check-icon,
  .reject-icon {
    width: 14px;
    height: 14px;
  }

  .step-label {
    margin-top: 0;
    text-align: left;
    width: auto;
    flex: 1;
    padding: 0;
    height: 24px; /* match dot height */
    display: flex;
    align-items: center;
  }

  .step-label span {
    font-size: 15px;
    font-weight: 700;
    line-height: 1;
  }

  .step-content-mobile {
    flex: 1 1 100%; /* Force wrap below label */
    margin-top: 12px;
    background: transparent;
    padding: 0;
    padding-left: 40px; /* Aligned with label text (24 dot + 16 margin) */
    box-sizing: border-box;
    overflow-x: hidden;
  }
}
</style>
