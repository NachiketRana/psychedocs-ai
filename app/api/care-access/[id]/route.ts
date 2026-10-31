import { fail, ok } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Revokes a doctor's access to the patient's record. Soft-revoke: we flip the
// care_access row to 'revoked' rather than deleting it, preserving the audit
// trail. Only the owning patient (or admin, via RLS) can do this.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const session = await getAuthSession();
  if (!session) {
    return fail("Unauthorized", 401);
  }

  if (session.profile.role !== "patient" && session.profile.role !== "admin") {
    return fail("Forbidden", 403);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_access")
    .update({
      status: "revoked",
      revoked_at: new Date().toISOString(),
      revoked_by: session.userId,
    })
    .eq("id", id)
    .eq("status", "active")
    .select("id, status, revoked_at")
    .single();

  if (error || !data) {
    return fail("Access grant not found or already revoked", 404);
  }

  return ok({ careAccess: data });
}
