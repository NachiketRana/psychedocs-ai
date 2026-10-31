export function getSupabaseConfig() {
  let url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  // Strip trailing /rest/v1 or trailing slashes if pasted from REST API docs
  url = url.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const isConfigured = Boolean(
    url &&
    anonKey &&
    !url.includes("<your-actual-project-ref>") &&
    !anonKey.includes("<your-actual-anon-key>")
  );
  return { url, anonKey, isConfigured };
}
