import { createClient } from "@supabase/supabase-js";

// Sanitize URL: strip quotes, trailing slashes, and accidental path suffixes like /rest/v1
const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/['"]/g, "");
const rawKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim().replace(/['"]/g, "");

// Make sure URL is strictly just https://<project-id>.supabase.co without trailing slash or path
const sanitizeUrl = (url: string) => {
  if (!url) return "";
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return url.replace(/\/+$/, "");
  }
};

const supabaseUrl = sanitizeUrl(rawUrl);
const supabaseAnonKey = rawKey;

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
      ? "✅ Configured with URL: " + supabaseUrl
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
