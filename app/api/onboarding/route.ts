import { fail, isIsoDate, isNonEmptyString, ok, readJson } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

type OnboardingBody = {
  fullName?: unknown;
  dateOfBirth?: unknown;
};

// Completes a new user's profile. The DB trigger already created a `profiles`
// and `patients` row on signup; this fills in the details the user supplies.
export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  const body = await readJson<OnboardingBody>(request);
  if (!body || !isNonEmptyString(body.fullName)) {
    return fail("fullName is required", 400);
  }

  if (body.dateOfBirth !== undefined && !isIsoDate(body.dateOfBirth)) {
    return fail("dateOfBirth must be a valid YYYY-MM-DD date", 400);
  }

  const fullName = body.fullName.trim();
  const supabase = await createClient();

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", session.userId);

  if (profileError) {
    return fail("Failed to update profile", 500);
  }

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .update({
      display_name: fullName,
      ...(body.dateOfBirth ? { date_of_birth: body.dateOfBirth } : {}),
    })
    .eq("user_id", session.userId)
    .select("id, display_name, date_of_birth")
    .single();

  if (patientError) {
    return fail("Failed to update patient record", 500);
  }

  return ok({ profile: { fullName }, patient });
}
