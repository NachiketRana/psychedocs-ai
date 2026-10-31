import { fail, isIsoTimestamp, isNonEmptyString, ok, readJson } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

type BookingBody = { doctorId?: unknown; scheduledAt?: unknown };

// Lists appointments visible to the current user. RLS already scopes rows:
// patients see their own, doctors see theirs, admins see all. We just shape
// the query per role so the client gets the joins it needs.
export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  const supabase = await createClient();
  const { role } = session.profile;

  if (role === "patient") {
    const { data, error } = await supabase
      .from("appointments")
      .select(
        "id, scheduled_at, status, doctor:profiles!appointments_doctor_id_fkey(id, full_name, specialization)",
      )
      .order("scheduled_at", { ascending: true });

    if (error) return fail("Failed to load appointments", 500);
    return ok({ appointments: data });
  }

  // Doctor / admin view.
  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, scheduled_at, status, patient:patients!appointments_patient_id_fkey(id, display_name)",
    )
    .order("scheduled_at", { ascending: true });

  if (error) return fail("Failed to load appointments", 500);
  return ok({ appointments: data });
}

// Books an appointment. Patients only. Inserting a row also fires the DB
// trigger that grants the doctor care-access to this patient.
export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  if (session.profile.role !== "patient") {
    return fail("Only patients can book appointments", 403);
  }

  const body = await readJson<BookingBody>(request);
  if (!body || !isNonEmptyString(body.doctorId)) {
    return fail("doctorId is required", 400);
  }
  if (!isIsoTimestamp(body.scheduledAt)) {
    return fail("scheduledAt must be a valid ISO timestamp", 400);
  }
  if (new Date(body.scheduledAt).getTime() <= Date.now()) {
    return fail("scheduledAt must be in the future", 400);
  }

  const supabase = await createClient();

  // Resolve the caller's patient record.
  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session.userId)
    .single();

  if (patientError || !patient) {
    return fail("Patient record not found", 404);
  }

  // Ensure the target is an approved doctor before booking.
  const { data: doctor, error: doctorError } = await supabase
    .from("profiles")
    .select("id, role, doctor_status")
    .eq("id", body.doctorId)
    .single();

  if (doctorError || !doctor) {
    return fail("Doctor not found", 404);
  }
  if (doctor.role !== "doctor" || doctor.doctor_status !== "approved") {
    return fail("Selected doctor is not available for booking", 400);
  }

  const { data: appointment, error: insertError } = await supabase
    .from("appointments")
    .insert({
      patient_id: patient.id,
      doctor_id: body.doctorId,
      scheduled_at: body.scheduledAt,
    })
    .select("id, scheduled_at, status, doctor_id")
    .single();

  if (insertError) {
    return fail("Failed to book appointment", 500);
  }

  return ok({ appointment }, 201);
}
