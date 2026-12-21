<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';

const { t } = useI18n();
const supabase = useSupabase();

// Opened from the floating launcher (GlobalContactLauncher)
const { emailModalOpen: isModalOpen } = useFloatingButtons();

const isLoading = ref(false);

const toEmail = ref(t('contact.loading'));
const fromEmail = ref('');
const subject = ref('');
const message = ref('');
const successMessage = ref('');
const errorMessage = ref('');

onMounted(async () => {
  const { data } = await supabase.from('settings').select('value').eq('key', 'support_email').single();

  if (data) {
    toEmail.value = data.value;
  } else {
    toEmail.value = 'contact@kakehashi-bridge.example';
  }
});

// Auto-fill email if logged in
watch(isModalOpen, (newVal) => {
  if (newVal) {
    if (authStore.user?.email) {
      fromEmail.value = authStore.user.email;
    }
    subject.value = '';
    message.value = '';
    successMessage.value = '';
    errorMessage.value = '';
  }
});

const sendEmail = async () => {
  if (!fromEmail.value || !subject.value || !message.value) {
    errorMessage.value = t('contact.error_all_fields');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(fromEmail.value)) {
    errorMessage.value = t('contact.error_invalid_email');
    return;
  }

  const lastSent = localStorage.getItem('lastEmailSentAt');
  if (lastSent) {
    const timeDiff = Date.now() - parseInt(lastSent);
    if (timeDiff < 60000) {
      // 60 detik cooldown
      errorMessage.value = t('contact.error_cooldown');
      return;
    }
  }

  isLoading.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    const { error } = await supabase.functions.invoke('contact-corporate', {
      body: {
        from_email: fromEmail.value,
        subject: subject.value,
        message: message.value,
      },
    });

    if (error) throw error;

    localStorage.setItem('lastEmailSentAt', Date.now().toString());
    successMessage.value = t('contact.success');
    setTimeout(() => {
      isModalOpen.value = false;
    }, 2000);
  } catch (error: unknown) {
    errorMessage.value = t('contact.error_failed');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div>
    <!-- PrimeVue Dialog for Modal -->
    <PDialog
      v-model:visible="isModalOpen"
      modal
      :header="$t('contact.title')"
      :style="{ width: '500px' }"
      class="p-fluid"
    >
      <div class="flex flex-col gap-4 pt-4">
        <div
          v-if="successMessage"
          class="relative rounded border border-green-400 bg-green-100 px-4 py-3 text-green-700"
        >
          {{ successMessage }}
        </div>

        <div v-if="errorMessage" class="relative rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
          {{ errorMessage }}
        </div>

        <div class="field">
          <label class="mb-1 block text-sm font-medium text-gray-700">{{ $t('contact.label_to') }}</label>
          <PInputText disabled :value="toEmail" class="w-full" />
        </div>

        <div class="field">
          <label class="mb-1 block text-sm font-medium text-gray-700">{{ $t('contact.label_from') }}</label>
          <PInputText v-model="fromEmail" type="email" :placeholder="$t('contact.placeholder_from')" class="w-full" />
        </div>

        <div class="field">
          <label class="mb-1 block text-sm font-medium text-gray-700">{{ $t('contact.label_subject') }}</label>
          <PInputText v-model="subject" :placeholder="$t('contact.placeholder_subject')" class="w-full" />
        </div>

        <div class="field">
          <label class="mb-1 block text-sm font-medium text-gray-700">{{ $t('contact.label_body') }}</label>
          <PTextarea v-model="message" rows="5" :placeholder="$t('contact.placeholder_body')" class="w-full" />
        </div>
      </div>

      <template #footer>
        <div class="mx-auto flex w-full justify-center gap-4 px-4 pb-4">
          <PButton :label="$t('contact.btn_close')" outlined class="basis-1/2" @click="isModalOpen = false" />
          <PButton
            :label="$t('contact.btn_send')"
            :loading="isLoading"
            class="basis-1/2 border-[#003433] bg-[#003433] hover:bg-[#002222]"
            @click="sendEmail"
          />
        </div>
      </template>
    </PDialog>
  </div>
</template>
