import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * One shared client. Only the anon/publishable key ever reaches the browser;
 * ownership is enforced by Postgres RLS, never by client-sent ids.
 * Null when the environment is not configured, so screens can say so plainly.
 */
export const supabase =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true },
      })
    : null;

export const isSupabaseConfigured = supabase !== null;
