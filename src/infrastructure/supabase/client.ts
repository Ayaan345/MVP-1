import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// This is a publishable browser key, not a secret. Database access is protected by RLS.
// Environment variables override these public defaults for staging or another deployment.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || "https://pivbzqbuukhgiujydyul.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_SgBqRgb3WhGjubX0fCNq3g_-6cOd6ai";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
    persistSession: true,
  },
});
