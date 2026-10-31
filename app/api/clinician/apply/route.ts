import { fail, isNonEmptyString, ok, readJson } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

type ApplyBody = {
  licenseNumber?: unknown;
  licenseDocumentUrl?: unknown;
  idProofUrl?: unknown;
  specialization?: unknown;
};

// A patient applies to become a doctor. This submits proof-of-license for
// admin review and moves the account into the 'doctor' role with a 'pending'
// status. Real access is only granted once an admin approves (see
// /api/admin/clinicians/[id]/review).
export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  if (session.profile.role !== "patient") {
    return fail("Only patient accounts can apply to become a clinician", 403);
  }

  const body = await readJson<ApplyBody>(request);
  if (
    !body ||
    !isNonEmptyString(body.licenseNumber) ||
    !isNonEmptyString(body.licenseDocumentUrl) ||
    !isNonEmptyString(body.idProofUrl)
  ) {
    return fail(
      "licenseNumber, licenseDocumentUrl and idProofUrl are required",
      400,
    );
  }

  const specialization = isNonEmptyString(body.specialization)
    ? body.specialization.trim()
    : null;

  const supabase = await createClient();

  const { error: verificationError } = await supabase
    .from("doctor_verifications")
    .insert({
      doctor_id: session.userId,
      license_number: body.licenseNumber.trim(),
      license_document_url: body.licenseDocumentUrl.trim(),
      id_proof_url: body.idProofUrl.trim(),
      status: "pending",
    });

  if (verificationError) {
    return fail("Failed to submit verification", 500);
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      role: "doctor",
      doctor_status: "pending",
      license_number: body.licenseNumber.trim(),
      specialization,
    })
    .eq("id", session.userId);

  if (profileError) {
    return fail("Failed to update profile role", 500);
  }

  return ok({ status: "pending" }, 201);
}
