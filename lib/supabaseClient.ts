import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseUrl.startsWith("http") &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-id") &&
    !supabaseUrl.includes("placeholder")
);

if (typeof window !== "undefined") {
  console.log(
    "Supabase Status Check:",
    isSupabaseConfigured
      ? "✅ Configured with URL " + supabaseUrl
      : "⚠️ Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
  );
}

const DUMMY_URL = "https://placeholder.supabase.co";
const DUMMY_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlhdCI6MTYwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ.placeholder";

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : DUMMY_URL,
  isSupabaseConfigured ? supabaseAnonKey : DUMMY_KEY
);
