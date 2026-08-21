import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Undefined when env vars are missing — app still works fully offline (localStorage only). */
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
