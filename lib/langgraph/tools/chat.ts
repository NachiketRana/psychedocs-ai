import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { runCursorPrompt } from "@/lib/cursor/client";
import { notImplemented } from "./shared";

export const retrievePatientContext = tool(
  async ({ patientId, query }: { patientId: string; query: string }) => {
    void patientId;
    void query;
    return notImplemented("retrieve_patient_context");
  },
  {
    name: "retrieve_patient_context",
    description:
      "Source-grounded retrieval over a patient's stored intake context and prior chat history. Returns relevant passages for grounding the reply.",
    schema: z.object({
      patientId: z.string(),
      query: z.string().describe("Current patient message or topic to ground against"),
    }),
  },
);

export const chatRespond = tool(
  async ({
    message,
    context,
  }: {
    patientId: string;
    message: string;
    context: string[];
  }) => {
    const grounding = context.length
      ? context.map((c, i) => `[${i + 1}] ${c}`).join("\n")
      : "(no prior context available)";
    const reply = await runCursorPrompt(
      `You are a supportive mental-health intake assistant talking to a patient about their symptoms. ` +
        `Be empathetic and clear. You do NOT diagnose, prescribe, or give medical treatment advice; ` +
        `you gather information and encourage them to share. If the message suggests crisis or self-harm, ` +
        `gently encourage immediate professional help.\n\n` +
        `GROUNDING CONTEXT:\n${grounding}\n\nPATIENT MESSAGE:\n${message}\n\nReply:`,
    );
    return { reply };
  },
  {
    name: "chat_respond",
    description:
      "LLM generation of an empathetic, non-diagnostic reply to a patient's symptom message, grounded in retrieved context. Never diagnoses or prescribes.",
    schema: z.object({
      patientId: z.string(),
      message: z.string(),
      context: z.array(z.string()).describe("Retrieved grounding passages"),
    }),
  },
);

export const saveChatMessage = tool(
  async (input: {
    conversationId: string;
    role: "patient" | "assistant";
    content: string;
  }) => {
    void input;
    return notImplemented("save_chat_message");
  },
  {
    name: "save_chat_message",
    description:
      "Persist a single conversation turn to ai_conversations / ai_messages in Supabase.",
    schema: z.object({
      conversationId: z.string(),
      role: z.enum(["patient", "assistant"]),
      content: z.string(),
    }),
  },
);

export const updateConversationSummary = tool(
  async ({ conversationId }: { conversationId: string }) => {
    void conversationId;
    return notImplemented("update_conversation_summary");
  },
  {
    name: "update_conversation_summary",
    description:
      "LLM update of a rolling summary of the symptom conversation, later surfaced to the clinician.",
    schema: z.object({
      conversationId: z.string(),
    }),
  },
);

export const chatTools = [
  retrievePatientContext,
  chatRespond,
  saveChatMessage,
  updateConversationSummary,
];
