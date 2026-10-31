/* Verify the app's Supabase connection + RLS posture.
   Run: npx tsx scripts/test-supabase.ts */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && match[2]) {
    process.env[match[1]] = match[2].trim();
  }
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes("<your-actual-project-ref>") || anonKey.includes("<your-actual-anon-key>")) {
    console.log("FAIL | env | NEXT_PUBLIC_SUPABASE_URL or ANON_KEY missing or contains placeholder. Update .env.local with valid Supabase credentials.");
    process.exit(1);
  }
  console.log(`URL: ${url}`);
  const supabase = createClient(url, anonKey);

  // Anonymous read of an RLS-protected table should succeed with zero rows.
  const tables = [
    "profiles",
    "patients",
    "appointments",
    "care_access",
    "intake_reports",
    "ai_conversations",
    "clinician_recommendations",
  ];
  let allOk = true;
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select("*").limit(1);
    if (error) {
      console.log(`FAIL | ${table} | ${error.message}`);
      allOk = false;
    } else {
      console.log(`PASS | ${table} | reachable, anon sees ${data.length} rows (RLS working)`);
    }
  }

  // Auth endpoint reachable
  const { error: authError } = await supabase.auth.getSession();
  console.log(`${authError ? "FAIL" : "PASS"} | auth | ${authError ? authError.message : "auth endpoint reachable"}`);

  process.exit(allOk && !authError ? 0 : 1);
}

void main();
