import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Service-role client — full read/write on `rag_demo`, bypasses RLS. Only
 * ever imported from server-side code (API routes, scripts). The
 * `import "server-only"` guard makes an accidental client-bundle import fail
 * the build instead of shipping the service-role key to the browser.
 */
export function createServiceSupabaseClient() {
  return createClient<Database, "rag_demo">(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { db: { schema: "rag_demo" }, auth: { persistSession: false } },
  );
}

/**
 * Anon-key server client for public reads (e.g. the /evals dashboard server
 * components) where we don't need service-role privileges.
 */
export function createAnonServerSupabaseClient() {
  return createClient<Database, "rag_demo">(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { db: { schema: "rag_demo" }, auth: { persistSession: false } },
  );
}
