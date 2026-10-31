import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { RiskSeverity, notImplemented } from "./shared";

export const getDocument = tool(
  async ({ documentId }: { documentId: string }) => {
    void documentId;
    return notImplemented("get_document");
  },
  {
    name: "get_document",
    description: "Read an intake document row (metadata + extracted text) from Supabase.",
    schema: z.object({ documentId: z.string() }),
  },
);

export const getConversation = tool(
  async ({ patientId }: { patientId: string }) => {
    void patientId;
    return notImplemented("get_conversation");
  },
  {
    name: "get_conversation",
    description: "Read a patient's symptom chat conversation and messages from Supabase.",
    schema: z.object({ patientId: z.string() }),
  },
);

export const persistAiDraft = tool(
  async (input: {
    patientId: string;
    draftType: "summary" | "diagnostic_suggestion";
    content: string;
  }) => {
    void input;
    return notImplemented("persist_ai_draft");
  },
  {
    name: "persist_ai_draft",
    description:
      "Persist an AI-generated summary or diagnostic suggestion as a draft with status pending_review (human-in-the-loop).",
    schema: z.object({
      patientId: z.string(),
      draftType: z.enum(["summary", "diagnostic_suggestion"]),
      content: z.string(),
    }),
  },
);

export const raiseRiskEscalation = tool(
  async (input: {
    patientId: string;
    severity: z.infer<typeof RiskSeverity>;
    protocol: string;
    sourceText: string;
  }) => {
    void input;
    return notImplemented("raise_risk_escalation");
  },
  {
    name: "raise_risk_escalation",
    description:
      "Fire a clinician alert and log a risk escalation when detect_risk_signals returns a high/critical result.",
    schema: z.object({
      patientId: z.string(),
      severity: RiskSeverity,
      protocol: z.string(),
      sourceText: z.string(),
    }),
  },
);

export const infraTools = [
  getDocument,
  getConversation,
  persistAiDraft,
  raiseRiskEscalation,
];
