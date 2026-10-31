import { fail, ok, readJson } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const VALID_STATUSES = ["scheduled", "completed", "cancelled", "no_show"] as const;
type AppointmentStatus = (typeof VALID_STATUSES)[number];

type UpdateBody = { status?: unknown };

function isStatus(value: unknown): value is AppointmentStatus {
  return (
    typeof value === "string" &&
    (VALID_STATUSES as readonly string[]).includes(value)
  );
}

// Updates an appointment's status.
// - Doctors (owner) and admins: any status. RLS scopes doctors to their own.
// - Patients: may only cancel their own appointment (RLS scopes ownership).
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  const body = await readJson<UpdateBody>(request);
  if (!body || !isStatus(body.status)) {
    return fail(`status must be one of: ${VALID_STATUSES.join(", ")}`, 400);
  }

  const { role } = session.profile;
  if (role === "patient" && body.status !== "cancelled") {
    return fail("Patients can only cancel appointments", 403);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: body.status })
    .eq("id", id)
    .select("id, scheduled_at, status")
    .single();

  if (error || !data) {
    return fail("Appointment not found or not permitted", 404);
  }

  return ok({ appointment: data });
}
