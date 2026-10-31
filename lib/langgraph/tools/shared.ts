import { z } from "zod";

export type ToolKind = "llm" | "deterministic" | "io";

export class NotImplementedError extends Error {
  constructor(toolName: string) {
    super(
      `Tool "${toolName}" is scaffolded but not wired yet. Implement its integration (Supabase / Cursor agent / OCR / STT) before use.`,
    );
    this.name = "NotImplementedError";
  }
}

export function notImplemented(toolName: string): never {
  throw new NotImplementedError(toolName);
}

export const RiskSeverity = z.enum(["none", "low", "moderate", "high", "critical"]);
export type RiskSeverity = z.infer<typeof RiskSeverity>;

export const ClinicalEntity = z.object({
  type: z.enum(["symptom", "medication", "diagnosis", "history_event"]),
  label: z.string(),
  confidence: z.number().min(0).max(1),
  sourceText: z.string().optional(),
});
export type ClinicalEntity = z.infer<typeof ClinicalEntity>;

export const Citation = z.object({
  claim: z.string(),
  sourceText: z.string(),
  offset: z.number().int().nonnegative().optional(),
});
export type Citation = z.infer<typeof Citation>;

export const PsychometricInstrument = z.enum([
  "PHQ-9",
  "GAD-7",
  "PCL-5",
  "AUDIT-C",
]);
export type PsychometricInstrument = z.infer<typeof PsychometricInstrument>;
