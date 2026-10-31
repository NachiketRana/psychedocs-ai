import { Annotation, END, START, Send, StateGraph } from "@langchain/langgraph";
import { z } from "zod";
import { runCursorJson, runCursorPrompt } from "@/lib/cursor/client";
import { exaMedicalSearch, type MedicalSource } from "@/lib/exa/client";
import {
  SPECIALTIES,
  SPECIALISTS,
  specialistCatalog,
  specialistDomains,
  type Specialty,
} from "./specialists";

export interface SpecialistFinding {
  specialty: Specialty;
  title: string;
  subQuestion: string;
  answer: string;
  sources: MedicalSource[];
}

const Classification = z.object({
  classifications: z
    .array(
      z.object({
        specialty: z.enum(SPECIALTIES),
        subQuestion: z
          .string()
          .describe("Targeted sub-question for this specialty"),
      }),
    )
    .min(1)
    .max(4),
});

const OrchestratorState = Annotation.Root({
  query: Annotation<string>,
  classifications: Annotation<z.infer<typeof Classification>["classifications"]>({
    reducer: (_current, update) => update,
    default: () => [],
  }),
  findings: Annotation<SpecialistFinding[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  finalAnswer: Annotation<string>({
    reducer: (_current, update) => update,
    default: () => "",
  }),
});

type OrchestratorStateType = typeof OrchestratorState.State;

async function classifyQuery(state: OrchestratorStateType) {
  const result = await runCursorJson(
    `You are a medical query router. Analyze the query and pick 1-4 medical specialties ` +
      `that should answer it, each with a targeted sub-question optimized for that specialty. ` +
      `Only include specialties that are truly relevant.\n\n` +
      `AVAILABLE SPECIALTIES:\n${specialistCatalog()}\n\n` +
      `Return JSON: { "classifications": [{ "specialty": "<id>", "subQuestion": "<question>" }] }\n\n` +
      `QUERY:\n${state.query}`,
    Classification,
  );
  return { classifications: result.classifications };
}

function routeToSpecialists(state: OrchestratorStateType): Send[] {
  const classifications = state.classifications.length
    ? state.classifications
    : [{ specialty: "general_medicine" as const, subQuestion: state.query }];
  return classifications.map(
    (c) =>
      new Send("specialist", {
        specialty: c.specialty,
        subQuestion: c.subQuestion,
      }),
  );
}

interface SpecialistInput {
  specialty: Specialty;
  subQuestion: string;
}

async function runSpecialist(input: SpecialistInput) {
  const { specialty, subQuestion } = input;
  const config = SPECIALISTS[specialty];

  const sources = await exaMedicalSearch(subQuestion, {
    includeDomains: specialistDomains(specialty),
    numResults: 5,
  });
  const grounding = sources.length
    ? sources
        .map((s, i) => `[${i + 1}] ${s.title}\n${s.url}\n${s.snippet}`)
        .join("\n\n")
    : "(no sources found)";

  const answer = await runCursorPrompt(
    `${config.persona} Ground your answer ONLY in the sources below and cite them inline ` +
      `with their [n] index. If the sources do not cover something, say so explicitly. ` +
      `This is educational decision-support information, never a diagnosis or personal ` +
      `treatment advice.\n\nSOURCES:\n${grounding}\n\nQUESTION:\n${subQuestion}\n\n` +
      `Grounded answer with [n] citations:`,
  );

  const finding: SpecialistFinding = {
    specialty,
    title: config.title,
    subQuestion,
    answer,
    sources,
  };
  return { findings: [finding] };
}

async function synthesizeFindings(state: OrchestratorStateType) {
  if (state.findings.length === 0) {
    return { finalAnswer: "No specialist findings were produced for this query." };
  }
  if (state.findings.length === 1) {
    return { finalAnswer: state.findings[0].answer };
  }

  const sections = state.findings
    .map((f) => `## ${f.title}\nSub-question: ${f.subQuestion}\n${f.answer}`)
    .join("\n\n");

  const finalAnswer = await runCursorPrompt(
    `You are a medical knowledge synthesizer. Combine the specialist findings below into one ` +
      `coherent, non-repetitive answer to the original question. Preserve inline [n] citations ` +
      `and attribute specialty-specific points to their specialty. Note any disagreement between ` +
      `specialists. Educational information only, not diagnosis.\n\n` +
      `ORIGINAL QUESTION:\n${state.query}\n\nSPECIALIST FINDINGS:\n${sections}\n\n` +
      `Synthesized answer:`,
  );
  return { finalAnswer };
}

export const medicalOrchestrator = new StateGraph(OrchestratorState)
  .addNode("classify", classifyQuery)
  .addNode("specialist", runSpecialist)
  .addNode("synthesize", synthesizeFindings)
  .addEdge(START, "classify")
  .addConditionalEdges("classify", routeToSpecialists, ["specialist"])
  .addEdge("specialist", "synthesize")
  .addEdge("synthesize", END)
  .compile();

export interface OrchestratorResult {
  answer: string;
  findings: SpecialistFinding[];
  specialtiesConsulted: Specialty[];
}

export async function askMedicalOrchestrator(
  query: string,
): Promise<OrchestratorResult> {
  const result = await medicalOrchestrator.invoke({ query });
  return {
    answer: result.finalAnswer,
    findings: result.findings,
    specialtiesConsulted: (result.findings as SpecialistFinding[]).map((f: SpecialistFinding) => f.specialty),
  };
}
