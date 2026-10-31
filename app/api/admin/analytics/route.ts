import { fail, ok } from "@/app/api/_lib/http";
import { requireApiRole } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

// Count-only helper: uses head requests so no row data is transferred.
async function count(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: string,
  filters: Record<string, string> = {},
): Promise<number> {
  let query = supabase.from(table).select("*", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) {
    query = query.eq(column, value);
  }
  const { count: total } = await query;
  return total ?? 0;
}

// High-level platform metrics for the admin dashboard.
export async function GET() {
  const { error: authError } = await requireApiRole(["admin"]);
  if (authError) {
    return authError;
  }

  const supabase = await createClient();

  try {
    const [
      patients,
      doctors,
      pendingDoctors,
      approvedDoctors,
      appointments,
      activeAccessGrants,
    ] = await Promise.all([
      count(supabase, "profiles", { role: "patient" }),
      count(supabase, "profiles", { role: "doctor" }),
      count(supabase, "profiles", { role: "doctor", doctor_status: "pending" }),
      count(supabase, "profiles", { role: "doctor", doctor_status: "approved" }),
      count(supabase, "appointments"),
      count(supabase, "care_access", { status: "active" }),
    ]);

    return ok({
      users: { patients, doctors },
      doctorVerification: { pending: pendingDoctors, approved: approvedDoctors },
      appointments,
      activeAccessGrants,
    });
  } catch {
    return fail("Failed to load analytics", 500);
  }
}
