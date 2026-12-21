import type { ErrorResponse, SuccessResponse } from '~/types/response';
import { ProfileService } from '~/services/profile';
import type { Education, GetAllWorkExperience, ProfileForm, WorkExperience } from '~/types/profile';

const profileService = new ProfileService();

export const useProfileStore = defineStore('profile', () => {
  const workExperiences = ref<WorkExperience[]>([]);
  const educations = ref<Education[]>([]);

  // Store-level fetch guards to prevent duplicate API calls across component remounts
  const _workExperienceFetched = ref(false);
  const _educationFetched = ref(false);

  const loading = reactive({
    save: false,
    allWorkExperience: false,
    allEducation: false,
    workExperience: false,
    education: false,
    deleteEducation: false,
    deleteWorkExperience: false,
  });

  const showModal = reactive({
    workExperience: false,
    education: false,
    deleteEducation: false,
    deleteWorkExperience: false,
  });

  const toast = useToast();

  const updateProfile = async (body: ProfileForm) => {
    loading.save = true;
    try {
      const res = await profileService.updateProfile(body);
      localStorage.removeItem('user-data');
      return res;
    } catch (err: unknown) {
      console.error(err);
      throw err;
    } finally {
      loading.save = false;
    }
  };

  const getAllEducation = async (body: { page: number; pageSize: number }, force = false) => {
    if (loading.allEducation) return;
    if (_educationFetched.value && !force) return;
    loading.allEducation = true;
    try {
      const response = await profileService.getAllEducation(body);

      const data = (response as SuccessResponse<Education[]>)?.data;
      educations.value = data;
      _educationFetched.value = true;
      loading.allEducation = false;
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.allEducation = false;
    }
  };

  const createEducation = async (body: Education) => {
    loading.education = true;
    try {
      const response = await profileService.createEducation(body);
      loading.education = false;
      showModal.education = false;
      getAllEducation({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.education = false;
    }
  };

  const updateEducation = async (body: Education) => {
    loading.education = true;
    try {
      const response = await profileService.updateEducation(body);
      loading.education = false;
      showModal.education = false;
      getAllEducation({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.education = false;
    }
  };

  const deleteEducation = async (body: { id: string }) => {
    loading.deleteEducation = true;
    try {
      const response = await profileService.deleteEducation(body);

      loading.deleteEducation = false;
      showModal.deleteEducation = false;
      showModal.education = false;

      getAllEducation({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.deleteEducation = false;
    }
  };

  const getAllWorkExperience = async (body: { page: number; pageSize: number }, force = false) => {
    if (loading.allWorkExperience) return;
    if (_workExperienceFetched.value && !force) return;
    loading.allWorkExperience = true;
    try {
      const response = await profileService.getAllWorkExperience(body);

      const data = (response as SuccessResponse<WorkExperience[]>)?.data;
      workExperiences.value = data;
      _workExperienceFetched.value = true;
      loading.allWorkExperience = false;
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.allWorkExperience = false;
    }
  };

  const createWorkExperience = async (body: WorkExperience) => {
    loading.workExperience = true;
    try {
      const response = await profileService.createWorkExperience(body);
      loading.workExperience = false;
      showModal.workExperience = false;
      getAllWorkExperience({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.workExperience = false;
    }
  };

  const updateWorkExperience = async (body: WorkExperience) => {
    loading.workExperience = true;
    try {
      const response = await profileService.updateWorkExperience(body);
      loading.workExperience = false;
      showModal.workExperience = false;
      getAllWorkExperience({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.workExperience = false;
    }
  };

  const deleteWorkExperience = async (body: { id: string }) => {
    loading.deleteWorkExperience = true;
    try {
      const response = await profileService.deleteWorkExperience(body);

      loading.deleteWorkExperience = false;
      showModal.deleteWorkExperience = false;
      showModal.workExperience = false;

      getAllWorkExperience({ page: 1, pageSize: 1000 }, true);
    } catch (error) {
      const errorMessage = (error as ErrorResponse).message;
      showErrorMessage(errorMessage);
      console.error(error);
      loading.deleteWorkExperience = false;
    }
  };

  const showErrorMessage = (errorMessage: string) => {
    if (!errorMessage?.toLowerCase()?.includes('unauthenticated')) {
      toast.add({ severity: 'error', summary: 'Error Message', detail: errorMessage, life: 3000 });
    }
  };

  return {
    loading,
    showModal,
    workExperiences,
    educations,
    updateProfile,
    createEducation,
    updateEducation,
    deleteEducation,
    getAllEducation,
    createWorkExperience,
    updateWorkExperience,
    getAllWorkExperience,
    deleteWorkExperience,
  };
});
