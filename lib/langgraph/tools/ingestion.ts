import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { runCursorJson } from "@/lib/cursor/client";
import {
  ClinicalEntity,
  PsychometricInstrument,
  RiskSeverity,
  notImplemented,
} from "./shared";

export const extractDocumentText = tool(
  async ({ fileUrl }: { fileUrl: string }) => {
    void fileUrl;
    return notImplemented("extract_document_text");
  },
  {
    name: "extract_document_text",
    description:
      "Extract raw text from an uploaded intake document (PDF or report image) given its Cloudinary secure URL. Deterministic OCR / PDF parsing, no LLM.",
    schema: z.object({
      fileUrl: z
        .string()
        .url()
        .describe("Cloudinary secure URL of the uploaded document"),
    }),
  },
);

export const transcribeVoice = tool(
  async ({ audioUrl }: { audioUrl: string }) => {
    void audioUrl;
    return notImplemented("transcribe_voice");
  },
  {
    name: "transcribe_voice",
    description:
      "Transcribe a patient's verbal intake history (voice recording URL) to text via ElevenLabs speech-to-text.",
    schema: z.object({
      audioUrl: z.string().url().describe("URL of the uploaded voice recording"),
    }),
  },
);

export const extractClinicalEntities = tool(
  async ({ text }: { text: string }) => {
    return runCursorJson(
      `Extract clinical entities from the following mental-health intake text. ` +
        `Return an array of objects with fields: type (one of "symptom", "medication", "diagnosis", "history_event"), ` +
        `label (short string), confidence (0-1), and sourceText (the exact sentence the entity came from). ` +
        `Only include entities explicitly supported by the text.\n\nINTAKE TEXT:\n${text}`,
      z.array(ClinicalEntity),
    );
  },
  {
    name: "extract_clinical_entities",
    description:
      "LLM extraction of symptoms, medications, diagnoses, and history events from intake text. Every entity must carry its source sentence.",
    schema: z.object({
      text: z.string().describe("Normalized intake text to analyze"),
    }),
  },
);

const PsychometricItem = z.object({
  instrument: PsychometricInstrument,
  itemNumber: z.number().int().positive(),
  response: z.number().int().min(0).max(4),
  sourceText: z.string().optional(),
});

export const detectPsychometricItems = tool(
  async ({ text }: { text: string }) => {
    return runCursorJson(
      `Detect validated screener item responses (PHQ-9, GAD-7, PCL-5, AUDIT-C) present in the following intake text. ` +
        `Return an array of objects with fields: instrument (one of "PHQ-9", "GAD-7", "PCL-5", "AUDIT-C"), ` +
        `itemNumber (integer), response (integer 0-4), and sourceText (the exact sentence). ` +
        `Do NOT score or total anything; only report detected per-item responses explicitly supported by the text.\n\nINTAKE TEXT:\n${text}`,
      z.array(PsychometricItem),
    );
  },
  {
    name: "detect_psychometric_items",
    description:
      "LLM detection of validated screener item responses (PHQ-9, GAD-7, etc.) present in the intake text. Returns per-item responses only; does NOT score.",
    schema: z.object({
      text: z.string().describe("Intake text that may contain screener answers"),
    }),
  },
);

type ScoreBand = { min: number; max: number; severity: string };

const INSTRUMENT_CONFIG: Record<
  z.infer<typeof PsychometricInstrument>,
  { itemCount: number; bands: ScoreBand[]; criticalItems: number[] }
> = {
  "PHQ-9": {
    itemCount: 9,
    bands: [
      { min: 0, max: 4, severity: "minimal" },
      { min: 5, max: 9, severity: "mild" },
      { min: 10, max: 14, severity: "moderate" },
      { min: 15, max: 19, severity: "moderately_severe" },
      { min: 20, max: 27, severity: "severe" },
    ],
    criticalItems: [9],
  },
  "GAD-7": {
    itemCount: 7,
    bands: [
      { min: 0, max: 4, severity: "minimal" },
      { min: 5, max: 9, severity: "mild" },
      { min: 10, max: 14, severity: "moderate" },
      { min: 15, max: 21, severity: "severe" },
    ],
    criticalItems: [],
  },
  "PCL-5": {
    itemCount: 20,
    bands: [
      { min: 0, max: 30, severity: "below_threshold" },
      { min: 31, max: 80, severity: "probable_ptsd" },
    ],
    criticalItems: [],
  },
  "AUDIT-C": {
    itemCount: 3,
    bands: [
      { min: 0, max: 2, severity: "low_risk" },
      { min: 3, max: 12, severity: "hazardous" },
    ],
    criticalItems: [],
  },
};

export const runPsychometricScoring = tool(
  async ({
    instrument,
    items,
  }: {
    instrument: z.infer<typeof PsychometricInstrument>;
    items: z.infer<typeof PsychometricItem>[];
  }) => {
    const config = INSTRUMENT_CONFIG[instrument];
    const relevant = items.filter((i) => i.instrument === instrument);
    const total = relevant.reduce((sum, i) => sum + i.response, 0);
    const band =
      config.bands.find((b) => total >= b.min && total <= b.max) ??
      config.bands[config.bands.length - 1];
    const criticalPositive = relevant
      .filter((i) => config.criticalItems.includes(i.itemNumber) && i.response > 0)
      .map((i) => i.itemNumber);
    const foundItems = new Set(relevant.map((i) => i.itemNumber));
    const missingItems = Array.from(
      { length: config.itemCount },
      (_, idx) => idx + 1,
    ).filter((n) => !foundItems.has(n));

    return {
      instrument,
      total,
      severity: band.severity,
      itemsFound: relevant.length,
      missingItems,
      criticalItemsPositive: criticalPositive,
    };
  },
  {
    name: "run_psychometric_scoring",
    description:
      "Deterministic rule-based scoring of a validated instrument from detected item responses. Never uses an LLM. Returns total, severity band, missing items, and positive critical items.",
    schema: z.object({
      instrument: PsychometricInstrument,
      items: z.array(PsychometricItem).describe("Detected per-item responses"),
    }),
  },
);

const SELF_HARM_PATTERNS: { pattern: RegExp; severity: z.infer<typeof RiskSeverity> }[] = [
  { pattern: /\b(kill(ing)? myself|end(ing)? (my|it all)|suicid\w*|tak(e|ing) my own life|not want to wake up)\b/i, severity: "critical" },
  { pattern: /\b(don'?t want to (be here|live)|better off dead)\b/i, severity: "critical" },
  { pattern: /\b(hurt myself|self[-\s]?harm|cutting)\b/i, severity: "high" },
  { pattern: /\b(hopeless|worthless|no reason to go on)\b/i, severity: "moderate" },
];

const SEVERITY_ORDER: z.infer<typeof RiskSeverity>[] = [
  "none",
  "low",
  "moderate",
  "high",
  "critical",
];

export const detectRiskSignals = tool(
  async ({ text }: { text: string }) => {
    const matches = SELF_HARM_PATTERNS.filter((p) => p.pattern.test(text));
    const severity = matches.reduce<z.infer<typeof RiskSeverity>>((max, m) => {
      return SEVERITY_ORDER.indexOf(m.severity) > SEVERITY_ORDER.indexOf(max)
        ? m.severity
        : max;
    }, "none");
    const escalate = severity === "high" || severity === "critical";

    return {
      severity,
      escalate,
      protocol: escalate ? "C-SSRS" : null,
      matchedSignals: matches.map((m) => m.pattern.source),
    };
  },
  {
    name: "detect_risk_signals",
    description:
      "Deterministic scan of text for suicidal ideation / self-harm signals. Returns severity and whether to escalate (C-SSRS). Used in both onboarding and chat graphs.",
    schema: z.object({
      text: z.string().describe("Patient text (intake or chat message) to scan"),
    }),
  },
);

export const storeIntakeContext = tool(
  async (input: {
    patientId: string;
    entities: z.infer<typeof ClinicalEntity>[];
    rawText: string;
  }) => {
    void input;
    return notImplemented("store_intake_context");
  },
  {
    name: "store_intake_context",
    description:
      "Persist normalized one-time intake context (raw text + extracted entities) to Supabase for the patient.",
    schema: z.object({
      patientId: z.string(),
      entities: z.array(ClinicalEntity),
      rawText: z.string(),
    }),
  },
);

export const ingestionTools = [
  extractDocumentText,
  transcribeVoice,
  extractClinicalEntities,
  detectPsychometricItems,
  runPsychometricScoring,
  detectRiskSignals,
  storeIntakeContext,
];
