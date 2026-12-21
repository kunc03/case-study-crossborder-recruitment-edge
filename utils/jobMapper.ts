import type { Job } from '~/types/job';
import { getImageUrl } from '~/composables/useSupabase';

export interface JobCardData {
  id?: number;
  companyName: string;
  jobTitle: string;
  description: string;
  japaneseLevelMin: string;
  japaneseLevelMax: string;
  requiredSkill: string;
  preferredSkills: string;
  salary: string;
  location: string;
  workingHour: string[];
  image: string;
}

export function mapJobToCardData(job: Job): JobCardData {
  let image = '';
  if (job.job_photos && job.job_photos.length > 0 && job.job_photos[0]?.image) {
    image = getImageUrl(job.job_photos[0].image);
  } else if (job.companies?.company_logo) {
    image = getImageUrl(job.companies.company_logo);
  }

  const salary =
    job.salary_start && job.salary_end
      ? `${job.salary_start.toLocaleString()} - ${job.salary_end.toLocaleString()} 円`
      : job.salary_description || 'Negotiable';

  const locationParts = [];
  if (job.prefecture) locationParts.push(job.prefecture);
  if (job.city) locationParts.push(job.city);
  const location = locationParts.length > 0 ? locationParts.join(', ') + ', Japan' : 'Japan';

  return {
    id: job.id,
    companyName: job.companies?.company_name || 'Unknown Company',
    jobTitle: job.job_title || '',
    description: job.job_description || '',
    japaneseLevelMin: job.japanese_level_min || '',
    japaneseLevelMax: job.japanese_level_max || '',
    requiredSkill: job.required_skill || '',
    preferredSkills: job.preferred_skills || '',
    workingHour: job.working_hours || [],
    salary,
    location,
    image,
  };
}
