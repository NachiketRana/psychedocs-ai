import { fail, ok } from "@/app/api/_lib/http";
import { requireApiApprovedDoctor } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

// Full patient record for a clinician: profile, appointments, intake reports,
// AI summary/diagnostic suggestions (latest), and symptom-chat history.
// Access is gated twice: the caller must be an approved doctor, AND RLS
// (has_active_access) only returns rows if an active care_access grant exists.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const { error: authError } = await requireApiApprovedDoctor();
  if (authError) return authError;

  const supabase = await createClient();

  const { data: patient, error } = await supabase
    .from("patients")
    .select("id, display_name, date_of_birth, created_at")
    .eq("id", id)
    .single();

  if (error || !patient) {
    // Either the patient does not exist or the doctor has no active access.
    return fail("Patient not found or access not granted", 404);
  }

  const [appointments, intakeReports, summary, suggestions, conversation] =
    await Promise.all([
      supabase
        .from("appointments")
        .select("id, scheduled_at, status")
        .eq("patient_id", id)
        .order("scheduled_at", { ascending: false }),
      supabase
        .from("intake_reports")
        .select("id, kind, url, transcript, created_at")
        .eq("patient_id", id)
        .order("created_at", { ascending: true }),
      supabase
        .from("ai_summaries")
        .select("id, summary, model, created_at")
        .eq("patient_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("ai_diagnostic_suggestions")
        .select("id, suggestions, model, created_at")
        .eq("patient_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("ai_conversations")
        .select("id")
        .eq("patient_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  let chatMessages: unknown[] = [];
  if (conversation.data) {
    const { data: messages } = await supabase
      .from("ai_messages")
      .select("id, role, content, urgency, created_at")
      .eq("conversation_id", conversation.data.id)
      .order("created_at", { ascending: true });
    chatMessages = messages ?? [];
  }

  return ok({
    patient,
    appointments: appointments.data ?? [],
    intakeReports: intakeReports.data ?? [],
    aiSummary: summary.data ?? null,
    aiDiagnosticSuggestions: suggestions.data ?? null,
    chatMessages,
  });
}
