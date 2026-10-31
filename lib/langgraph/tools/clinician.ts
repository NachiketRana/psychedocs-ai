import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { runCursorJson, runCursorPrompt } from "@/lib/cursor/client";
import { Citation, notImplemented } from "./shared";

export const checkPatientAccess = tool(
  async ({ clinicianId, patientId }: { clinicianId: string; patientId: string }) => {
    void clinicianId;
    void patientId;
    return notImplemented("check_patient_access");
  },
  {
    name: "check_patient_access",
    description:
      "Guard: verify the clinician has an active care_access grant to the patient. Must pass before any clinician-side read of patient PHI.",
    schema: z.object({
      clinicianId: z.string(),
      patientId: z.string(),
    }),
  },
);

export const gatherPatientRecord = tool(
  async ({ patientId }: { patientId: string }) => {
    void patientId;
    return notImplemented("gather_patient_record");
  },
  {
    name: "gather_patient_record",
    description:
      "Assemble a patient's reports, symptom chat history, psychometric scores, and risk flags into a single record payload for summarization.",
    schema: z.object({
      patientId: z.string(),
    }),
  },
);

export const summarizePatientRecord = tool(
  async ({ record }: { patientId: string; record: string }) => {
    const summary = await runCursorPrompt(
      `Summarize the following mental-health patient record for a clinician preparing for a session. ` +
        `Be concise and factual, grounded only in the provided record. Cover presenting concerns, ` +
        `relevant history, psychometric scores, and any risk flags. This is a draft for clinician review, ` +
        `not a diagnosis.\n\nPATIENT RECORD:\n${record}`,
    );
    return { summary };
  },
  {
    name: "summarize_patient_record",
    description:
      "LLM summary of the patient's reports and symptom chat for the clinician. Output is a draft requiring clinician review.",
    schema: z.object({
      patientId: z.string(),
      record: z.string().describe("Serialized record from gather_patient_record"),
    }),
  },
);

const DiagnosticSuggestion = z.object({
  suggestion: z.string(),
  rationale: z.string(),
  sourceText: z.string().optional(),
});

export const suggestDiagnostics = tool(
  async ({ record }: { patientId: string; record: string }) => {
    return runCursorJson(
      `Based only on the following patient record, suggest possible diagnostics or screening tests ` +
        `for the clinician to CONSIDER. These are suggestions, never decisions or a diagnosis. ` +
        `Return an array of objects with fields: suggestion (string), rationale (string), and ` +
        `sourceText (the exact supporting sentence from the record).\n\nPATIENT RECORD:\n${record}`,
      z.array(DiagnosticSuggestion),
    );
  },
  {
    name: "suggest_diagnostics",
    description:
      "LLM suggestion of possible diagnostics / tests for clinician consideration. Suggestions only, never decisions; each must carry citations.",
    schema: z.object({
      patientId: z.string(),
      record: z.string(),
    }),
  },
);

export const attachSourceCitations = tool(
  async ({ claims, sourceText }: { claims: string[]; sourceText: string }) => {
    const sentences = sourceText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const citations = claims.map((claim) => {
      const keywords = claim
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 4);
      let best = "";
      let bestScore = 0;
      for (const sentence of sentences) {
        const lower = sentence.toLowerCase();
        const score = keywords.filter((k) => lower.includes(k)).length;
        if (score > bestScore) {
          bestScore = score;
          best = sentence;
        }
      }
      return {
        claim,
        sourceText: best,
        offset: best ? sourceText.indexOf(best) : undefined,
      };
    });

    return citations satisfies z.infer<typeof Citation>[];
  },
  {
    name: "attach_source_citations",
    description:
      "Deterministic linking of each AI claim/suggestion to its most relevant source sentence in the original text.",
    schema: z.object({
      claims: z.array(z.string()),
      sourceText: z.string(),
    }),
  },
);

export const createRecommendation = tool(
  async (input: {
    clinicianId: string;
    patientId: string;
    type: "test" | "medication" | "note";
    details: string;
    fromSuggestion: boolean;
  }) => {
    void input;
    return notImplemented("create_recommendation");
  },
  {
    name: "create_recommendation",
    description:
      "Clinician action: persist the final decision (manual or a chosen AI suggestion) and deliver it to the patient's dashboard.",
    schema: z.object({
      clinicianId: z.string(),
      patientId: z.string(),
      type: z.enum(["test", "medication", "note"]),
      details: z.string(),
      fromSuggestion: z
        .boolean()
        .describe("True if this recommendation was picked from an AI suggestion"),
    }),
  },
);

export const clinicianTools = [
  checkPatientAccess,
  gatherPatientRecord,
  summarizePatientRecord,
  suggestDiagnostics,
  attachSourceCitations,
  createRecommendation,
];
