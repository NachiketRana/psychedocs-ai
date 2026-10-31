import { fail, ok } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Tests/medications the signed-in patient has received from clinicians.
export async function GET() {
  const session = await getAuthSession();
  if (!session) return fail("Unauthorized", 401);

  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session.userId)
    .single();
  if (!patient) return fail("Patient record not found", 404);

  const { data, error } = await supabase
    .from("clinician_recommendations")
    .select(
      "id, kind, details, status, created_at, doctor:profiles!clinician_recommendations_doctor_id_fkey(id, full_name, specialization)",
    )
    .eq("patient_id", patient.id)
    .order("created_at", { ascending: false });

  if (error) return fail("Failed to load recommendations", 500);
  return ok({ recommendations: data });
}
