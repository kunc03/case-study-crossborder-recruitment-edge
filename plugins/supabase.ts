export default defineNuxtPlugin((_nuxtApp) => {
  // Initialize supabase synchronously during plugin execution
  // This ensures useSupabase() has context and can initialize the global 'supabase' variable
  // before any async boundaries are reached.
  try {
    useSupabase();
  } catch (error) {
    console.error('[Supabase Plugin] Failed to initialize Supabase client:', error);
  }
});
