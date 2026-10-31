import { CrisisBanner } from "@/components/crisis-banner";
import { PageHeader } from "@/components/page-header";
import { ChatPanel } from "@/components/patient/chat-panel";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function ChatPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session!.userId)
    .single();

  const { data: conversation } = await supabase
    .from("ai_conversations")
    .select("id")
    .eq("patient_id", patient?.id ?? "")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let initialMessages: {
    id: string;
    role: string;
    content: string;
    urgency: string | null;
  }[] = [];

  if (conversation) {
    const { data: messages } = await supabase
      .from("ai_messages")
      .select("id, role, content, urgency")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });
    initialMessages = messages ?? [];
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="AI symptom chat"
        description="Talk through how you're feeling. Supportive guidance only — your clinician makes all medical decisions."
      />
      <div className="mb-4">
        <CrisisBanner />
      </div>
      <ChatPanel initialMessages={initialMessages} />
    </div>
  );
}
