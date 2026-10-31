import { fail, ok } from "@/app/api/_lib/http";
import { getAuthSession } from "@/lib/auth/session";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary/client";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB demo limit
const KINDS = ["image", "voice", "text"] as const;
type IntakeKind = (typeof KINDS)[number];

async function getOwnPatientId(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", userId)
    .single();
  return data?.id ?? null;
}

// Patient's own one-time onboarding context uploads.
export async function GET() {
  const session = await getAuthSession();
  if (!session) return fail("Unauthorized", 401);

  const patientId = await getOwnPatientId(session.userId);
  if (!patientId) return fail("Patient record not found", 404);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("intake_reports")
    .select("id, kind, url, transcript, created_at")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: true });

  if (error) return fail("Failed to load intake reports", 500);
  return ok({ reports: data });
}

// Accepts multipart form-data: kind + (file | transcript). Image/voice files
// are stored in Cloudinary (synthetic demo data only); text goes straight to
// the transcript column. Voice-to-text transcription is a marked integration
// point - audio is stored and a transcript can be supplied alongside it.
export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) return fail("Unauthorized", 401);

  if (session.profile.role !== "patient") {
    return fail("Only patients can upload intake reports", 403);
  }

  const patientId = await getOwnPatientId(session.userId);
  if (!patientId) return fail("Patient record not found", 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Expected multipart form data", 400);
  }

  const kind = form.get("kind");
  if (typeof kind !== "string" || !KINDS.includes(kind as IntakeKind)) {
    return fail("kind must be one of: image, voice, text", 400);
  }

  const transcriptRaw = form.get("transcript");
  const transcript =
    typeof transcriptRaw === "string" && transcriptRaw.trim().length > 0
      ? transcriptRaw.trim()
      : null;

  const file = form.get("file");
  let url: string | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_BYTES) {
      return fail("File too large (max 10MB)", 400);
    }
    if (!isCloudinaryConfigured) {
      return fail(
        "File storage is not configured on the server (Cloudinary env vars missing)",
        503,
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type || "application/octet-stream"};base64,${buffer.toString("base64")}`;

    try {
      const uploaded = await getCloudinary().uploader.upload(dataUri, {
        folder: `psychedocs/intake/${patientId}`,
        resource_type: "auto",
      });
      url = uploaded.secure_url;
    } catch {
      return fail("File upload failed", 502);
    }
  }

  if (kind === "text" && !transcript) {
    return fail("transcript is required for text reports", 400);
  }
  if (kind !== "text" && !url) {
    return fail("file is required for image and voice reports", 400);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("intake_reports")
    .insert({ patient_id: patientId, kind, url, transcript })
    .select("id, kind, url, transcript, created_at")
    .single();

  if (error) return fail("Failed to save intake report", 500);
  return ok({ report: data }, 201);
}
