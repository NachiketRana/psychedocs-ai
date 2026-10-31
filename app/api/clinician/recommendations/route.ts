import { fail, isNonEmptyString, ok, readJson } from "@/app/api/_lib/http";
import { requireApiApprovedDoctor } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

type SendBody = { patientId?: unknown; kind?: unknown; details?: unknown };

// Recommendations this clinician has issued.
export async function GET() {
  const { error: authError, session } = await requireApiApprovedDoctor();
  if (authError) return authError;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clinician_recommendations")
    .select(
      "id, kind, details, status, created_at, patient:patients!clinician_recommendations_patient_id_fkey(id, display_name)",
    )
    .eq("doctor_id", session.userId)
    .order("created_at", { ascending: false });

  if (error) return fail("Failed to load recommendations", 500);
  return ok({ recommendations: data });
}

// Sends a test/medication recommendation to a patient's dashboard. RLS
// additionally enforces the active care_access grant.
export async function POST(request: Request) {
  const { error: authError, session } = await requireApiApprovedDoctor();
  if (authError) return authError;

  const body = await readJson<SendBody>(request);
  if (!body || !isNonEmptyString(body.patientId)) {
    return fail("patientId is required", 400);
  }
  if (body.kind !== "test" && body.kind !== "medication") {
    return fail("kind must be 'test' or 'medication'", 400);
  }
  if (!isNonEmptyString(body.details)) {
    return fail("details is required", 400);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clinician_recommendations")
    .insert({
      patient_id: body.patientId,
      doctor_id: session.userId,
      kind: body.kind,
      details: body.details.trim(),
    })
    .select("id, kind, details, status, created_at")
    .single();

  if (error) {
    // Most common cause: no active care_access grant (RLS rejects insert).
    return fail("Failed to send recommendation (check patient access)", 403);
  }

  return ok({ recommendation: data }, 201);
}
