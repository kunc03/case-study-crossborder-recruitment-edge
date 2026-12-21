import type { Job } from '~/types/job';
import { getImageUrl } from '~/composables/useSupabase';

export const mapJobDetailToComponent = (
  t: (_key: string, _args?: Record<string, unknown>) => string,
  data: Job | null,
) => {
  if (!data) return null;

  const job = data;
  const company = data.companies;
  const branch = data.company_branches;
  const photos = data.job_photos || [];

  // Sort photos by sort field
  const sortedPhotos = photos.sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const galleryImages = sortedPhotos.map((photo) => photo.image);

  const detailSections = [
    {
      title: 'job_portal.detail.sections.openings',
      tags: [],
      body: job.job_opening || '',
    },
    {
      title: 'job_portal.detail.sections.description',
      tags: job.job_description_tag || [],
      body: job.job_description || '',
    },
  ].filter((section) => section.body && section.body.trim());

  const talentSection = {
    title: 'job_portal.detail.sections.talent',
    applicationRequirement: job.application_requirement || '',
    ageRange:
      job.age_start && job.age_end
        ? `${job.age_start} - ${job.age_end}`
        : job.age_start
          ? `${job.age_start}+`
          : job.age_end
            ? `Up to ${job.age_end}`
            : '',
    requiredSkill: job.required_skill || '',
    preferredSkill: job.preferred_skills || '',
    qualification: job.qualification || '',
  };

  const workingCondition = {
    salaryRange: job.salary_start && job.salary_end ? formatSalary(t, job.salary_start, job.salary_end) : '',
    salaryDescription: job.salary_description || '',
    workEnvironment: job.work_env || '',
    workEnvironmentTags: job.work_env_tag || [],
    transferPossibility: job.transfer || '',
    workingHours: job.working_hours || [],
    workingHoursDesc: job.working_hours_desc || '',
    benefitsDescription: job.benefits_description || '',
    benefitsTags: job.benefits_tag || [],
    holidayLeave: job.holiday_leave || '',
    holidayLeaveTags: job.holiday_leave_tag || [],
  };

  // Map to component format
  return {
    id: job.id,
    title: job.job_title || '',
    company: company?.company_name || '',
    location: `${company?.city || branch?.city || ''}, ${company?.prefecture || branch?.prefecture || ''}`.trim(),
    salary: formatSalary(t, job.salary_start, job.salary_end),
    type: job.job_type || 'Full-time',
    postedDate: formatPostedDate(t, job.created_at),
    image: galleryImages[0] || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=1200&h=600&fit=crop',
    tags: job.job_description_tag || [],
    description: job.job_description || '',
    detailSections,
    gallery:
      galleryImages.length > 0
        ? galleryImages
        : [
            'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&h=600&fit=crop',
            'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&h=600&fit=crop',
            'https://images.unsplash.com/photo-1504813184591-01572f98c85f?w=800&h=600&fit=crop',
            'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&h=600&fit=crop',
          ],

    companyInfo: {
      id: company?.id || '',
      name: company?.company_name || '',
      logo: company?.company_logo ? getImageUrl(company.company_logo) : '',
      description: company?.company_description || '',
      employees:
        company?.no_employee_start && company?.no_employee_end
          ? `${company.no_employee_start}-${company.no_employee_end}`
          : '',
      industry: company?.industry_sector || '',
      website: company?.company_website || '',
      founded: company?.established_year ? new Date(company.established_year).getFullYear().toString() : '',
      stats: {
        jobs: 1, // You might want to fetch actual count
        address: company?.company_address || branch?.address || '',
        category: company?.industry_sector || '',
      },
      profile: company?.company_description || '',
      mapImage: '', // Not used with embedded map
      mapUrl: branch?.maps || company?.maps || 'https://www.google.com/maps',
      videoUrl: company?.video || '',
    },

    // Additional data for sidebar
    placeOfWork: job.place_of_work || '',
    japaneseLevelMin: job.japanese_level_min || '',
    japaneseLevelMax: job.japanese_level_max || '',
    visaType: job.visa_type || '',
    contract: job.contract || '',
    workingHours: job.working_hours_desc || '',
    talentSection: Object.values(talentSection).some((value) => !!value) ? talentSection : null,
    workingCondition: Object.values(workingCondition).some((value) => {
      if (Array.isArray(value)) return value.length > 0;
      return !!value;
    })
      ? workingCondition
      : null,
  };
};

const formatSalary = (
  t: (_key: string, _args?: Record<string, unknown>) => string,
  start?: number,
  end?: number,
): string => {
  if (!start && !end) return t('job_portal.labels.salary_not_disclosed');

  const formatter = new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  });

  if (start && end) {
    const startFormatted = formatter.format(start);
    const endFormatted = formatter.format(end);
    return t('job_portal.labels.salary_range', { start: startFormatted, end: endFormatted });
  } else if (start) {
    return t('job_portal.labels.salary_from', { start: formatter.format(start) });
  } else if (end) {
    return t('job_portal.labels.salary_up_to', { end: formatter.format(end) });
  }

  return t('job_portal.labels.salary_not_disclosed');
};

// eslint-disable-next-line
const formatPostedDate = (t: (_key: string, _args?: Record<string, unknown>) => string, date?: string): string => {
  if (!date) return t('job_portal.labels.posted_just_now');

  const now = new Date();
  const posted = new Date(date);
  const diffTime = Math.abs(now.getTime() - posted.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return t('job_portal.labels.posted_just_now');
  if (diffDays === 1) return t('job_portal.labels.posted_days', { count: 1 });
  if (diffDays < 7) return t('job_portal.labels.posted_days', { count: diffDays });
  if (diffDays < 30) return t('job_portal.labels.posted_days', { count: diffDays }); // Adjust if needed to weeks/months

  return t('job_portal.labels.posted_days', { count: diffDays });
};

const formatWorkingHours = (start?: string, end?: string): string => {
  if (!start && !end) return '';

  const formatTime = (time?: string) => {
    if (!time) return '';
    return time.substring(0, 5); // Get HH:MM from HH:MM:SS
  };

  const startTime = formatTime(start);
  const endTime = formatTime(end);

  if (startTime && endTime) {
    return `${startTime} - ${endTime}`;
  }

  return '';
};
