import { fail, isNonEmptyString, ok, readJson } from "@/app/api/_lib/http";
import { requireApiRole } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

type ReviewBody = { decision?: unknown; rejectionReason?: unknown };

// Admin approves or rejects a doctor application. `id` is the doctor's profile
// id. Approval flips doctor_status to 'approved' (unlocking doctor routes);
// rejection records a reason. The verification row is stamped for audit.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const { error: authError, session } = await requireApiRole(["admin"]);
  if (authError) {
    return authError;
  }

  const body = await readJson<ReviewBody>(request);
  const decision = body?.decision;
  if (decision !== "approved" && decision !== "rejected") {
    return fail("decision must be 'approved' or 'rejected'", 400);
  }

  if (decision === "rejected" && !isNonEmptyString(body?.rejectionReason)) {
    return fail("rejectionReason is required when rejecting", 400);
  }

  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .update({ doctor_status: decision })
    .eq("id", id)
    .eq("role", "doctor")
    .select("id, doctor_status")
    .single();

  if (profileError || !profile) {
    return fail("Doctor profile not found", 404);
  }

  const { error: verificationError } = await supabase
    .from("doctor_verifications")
    .update({
      status: decision,
      reviewed_by: session.userId,
      reviewed_at: new Date().toISOString(),
      rejection_reason:
        decision === "rejected" ? (body?.rejectionReason as string) : null,
    })
    .eq("doctor_id", id)
    .eq("status", "pending");

  if (verificationError) {
    return fail("Failed to update verification record", 500);
  }

  return ok({ doctor: profile });
}
