import type { GeneratedCv } from '~/types/generatedCv';

export class GeneratedCvService {
  private get supabase() {
    return useSupabase();
  }

  async saveGeneratedCv(body: GeneratedCv) {
    const {
      work_experiences,
      family_members,
      education_histories,
      created_at: _createdAt,
      updated_at: _updatedAt,
      ...mainData
    } = body;

    const formsCopy = { ...mainData };
    const userId = formsCopy.profiles_id;

    if (formsCopy.photo instanceof File) {
      const file = formsCopy.photo;
      const filePath = `generated-cv/photo/${userId}/${file.name}`;

      const { data, error } = await this.supabase.storage.from('Uploads').upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

      if (error) throw error;
      formsCopy.photo = data.path;
    }

    let generatedCvId = formsCopy.id;

    if (generatedCvId) {
      // Update
      const { error } = await this.supabase
        .from('generated_cv')
        .update(formsCopy as never)
        .eq('id', generatedCvId);

      if (error) throw error;

      // Delete children for re-insert (simpler than update logic)
      await Promise.all([
        this.supabase.from('cv_work_experiences').delete().eq('generated_cv_id', generatedCvId),
        this.supabase.from('cv_family_members').delete().eq('generated_cv_id', generatedCvId),
        this.supabase.from('cv_education_histories').delete().eq('generated_cv_id', generatedCvId),
      ]);
    } else {
      // Insert
      const { data, error } = await this.supabase
        .from('generated_cv')
        .insert(formsCopy as never)
        .select()
        .single();

      if (error) throw error;
      generatedCvId = (data as Record<string, string>).id;
    }

    // Insert new children
    const childInserts = [];

    if (work_experiences?.length) {
      childInserts.push(
        this.supabase.from('cv_work_experiences').insert(
          work_experiences.map(({ id: _id, created_at: _ca, updated_at: _ua, ...w }) => ({
            ...w,
            generated_cv_id: generatedCvId,
          })) as never,
        ),
      );
    }

    if (family_members?.length) {
      childInserts.push(
        this.supabase.from('cv_family_members').insert(
          family_members.map(({ id: _id, created_at: _ca, updated_at: _ua, ...f }) => ({
            ...f,
            generated_cv_id: generatedCvId,
          })) as never,
        ),
      );
    }

    if (education_histories?.length) {
      childInserts.push(
        this.supabase.from('cv_education_histories').insert(
          education_histories.map(({ id: _id, created_at: _ca, updated_at: _ua, ...e }) => ({
            ...e,
            generated_cv_id: generatedCvId,
          })) as never,
        ),
      );
    }

    if (childInserts.length) {
      const results = await Promise.all(childInserts);
      const firstError = results.find((r) => r.error);
      if (firstError) throw firstError.error;
    }

    return generatedCvId;
  }

  async getLatestGeneratedCv(profileId: string) {
    const { data, error } = await this.supabase
      .from('generated_cv')
      .select(
        `
        *,
        work_experiences:cv_work_experiences(*),
        family_members:cv_family_members(*),
        education_histories:cv_education_histories(*)
      `,
      )
      .eq('profiles_id', profileId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
}
