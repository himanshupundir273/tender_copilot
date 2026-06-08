import { createClient } from "@supabase/supabase-js";
import { createMockSupabaseClient } from "./mock-supabase";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseServerConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabaseServer = isSupabaseServerConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
      },
    })
  : createMockSupabaseClient();

export const supabaseServerClient = supabaseServer;
