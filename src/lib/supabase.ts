import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Client Supabase côté serveur. Renvoie null tant que les variables ne sont pas configurées. */
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
