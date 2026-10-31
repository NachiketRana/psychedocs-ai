import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { runCursorPrompt } from "@/lib/cursor/client";
import {
  TRUSTED_DOMAINS,
  exaFetch,
  exaMedicalSearch,
  type MedicalSource,
} from "@/lib/exa/client";

function formatSources(sources: MedicalSource[]): string {
  if (!sources.length) return "(no sources found)";
  return sources
    .map((s, i) => `[${i + 1}] ${s.title}\n${s.url}\n${s.snippet}`)
    .join("\n\n");
}

export const medicalSearch = tool(
  async ({ query, numResults }: { query: string; numResults?: number }) => {
    const sources = await exaMedicalSearch(query, {
      numResults,
      includeDomains: [...TRUSTED_DOMAINS.general, ...TRUSTED_DOMAINS.research],
    });
    return { sources };
  },
  {
    name: "medical_search",
    description:
      "Search authoritative medical sources (MedlinePlus, Mayo Clinic, NIH, CDC, WHO, PubMed) via Exa. Returns titled sources with URLs and snippets for grounding. Always cite the returned URLs.",
    schema: z.object({
      query: z.string().describe("Natural-language medical question or topic"),
      numResults: z.number().int().min(1).max(20).optional(),
    }),
  },
);

export const lookupMedication = tool(
  async ({ name }: { name: string }) => {
    const sources = await exaMedicalSearch(
      `${name} medication uses dosage side effects warnings interactions`,
      { includeDomains: [...TRUSTED_DOMAINS.medication], numResults: 6 },
    );
    return { medication: name, sources };
  },
  {
    name: "lookup_medication",
    description:
      "Look up a medication's uses, dosing, side effects, warnings, and interactions from drug references (DailyMed, Drugs.com, RxList, MedlinePlus, FDA) via Exa.",
    schema: z.object({
      name: z.string().describe("Medication / drug name"),
    }),
  },
);

export const lookupDisease = tool(
  async ({ name }: { name: string }) => {
    const sources = await exaMedicalSearch(
      `${name} overview symptoms causes diagnosis treatment`,
      {
        includeDomains: [
          ...TRUSTED_DOMAINS.general,
          ...TRUSTED_DOMAINS.mentalHealth,
        ],
        numResults: 6,
      },
    );
    return { condition: name, sources };
  },
  {
    name: "lookup_disease",
    description:
      "Look up a disease / condition overview, symptoms, causes, diagnosis, and treatment from authoritative sources (MedlinePlus, Mayo Clinic, NIH, NIMH, CDC, WHO) via Exa.",
    schema: z.object({
      name: z.string().describe("Disease or condition name"),
    }),
  },
);

export const lookupDrugInteractions = tool(
  async ({ drugs }: { drugs: string[] }) => {
    const sources = await exaMedicalSearch(
      `drug interactions between ${drugs.join(" and ")}`,
      { includeDomains: [...TRUSTED_DOMAINS.medication], numResults: 6 },
    );
    return { drugs, sources };
  },
  {
    name: "lookup_drug_interactions",
    description:
      "Look up potential interactions between two or more medications from drug references via Exa.",
    schema: z.object({
      drugs: z.array(z.string()).min(2).describe("Two or more drug names"),
    }),
  },
);

export const fetchMedicalSource = tool(
  async ({ url }: { url: string }) => {
    const source = await exaFetch(url);
    return { source };
  },
  {
    name: "fetch_medical_source",
    description:
      "Fetch the full text of a specific authoritative medical URL (e.g. a source returned by medical_search) for deeper grounding.",
    schema: z.object({
      url: z.string().url().describe("URL of the medical page to read"),
    }),
  },
);

export const medicalExpertAnswer = tool(
  async ({ question, domain }: { question: string; domain?: "general" | "medication" | "mentalHealth" | "research" }) => {
    const includeDomains = [
      ...TRUSTED_DOMAINS[domain ?? "general"],
      ...(domain === "general" ? TRUSTED_DOMAINS.research : []),
    ];
    const sources = await exaMedicalSearch(question, {
      includeDomains,
      numResults: 6,
    });
    const answer = await runCursorPrompt(
      `You are a medical knowledge assistant grounding your answer ONLY in the sources below. ` +
        `Answer the question factually and cite sources inline using their [n] index. ` +
        `If the sources do not cover something, say so. Do not give personalized diagnosis or treatment; ` +
        `this is educational information for a clinician's consideration.\n\n` +
        `SOURCES:\n${formatSources(sources)}\n\nQUESTION:\n${question}\n\nGrounded answer with [n] citations:`,
    );
    return { answer, sources };
  },
  {
    name: "medical_expert_answer",
    description:
      "Answer a medical question as an expert by retrieving authoritative sources via Exa and synthesizing a grounded, cited answer with the Cursor model. Educational only, not diagnosis.",
    schema: z.object({
      question: z.string(),
      domain: z
        .enum(["general", "medication", "mentalHealth", "research"])
        .optional()
        .describe("Which trusted-source set to search; defaults to general"),
    }),
  },
);

export const medicalTools = [
  medicalSearch,
  lookupMedication,
  lookupDisease,
  lookupDrugInteractions,
  fetchMedicalSource,
  medicalExpertAnswer,
];
