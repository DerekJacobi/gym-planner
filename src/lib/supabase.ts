import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null when the site was built without Supabase settings: the app then runs in
 *  "local mode", saving to this browser only (handy for trying it out). */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const isLocalMode = !supabase;
