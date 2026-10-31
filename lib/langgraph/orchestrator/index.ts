import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { askMedicalOrchestrator, medicalOrchestrator } from "./graph";

export {
  askMedicalOrchestrator,
  medicalOrchestrator,
  type OrchestratorResult,
  type SpecialistFinding,
} from "./graph";
export * from "./specialists";

export const consultMedicalSpecialists = tool(
  async ({ query }: { query: string }) => {
    return askMedicalOrchestrator(query);
  },
  {
    name: "consult_medical_specialists",
    description:
      "Route a medical question to the relevant specialty subagents (psychiatry, pediatrics, cardiology, neurology, pharmacology, etc.). Each specialist grounds its answer in authoritative sources via Exa; findings are synthesized into one cited answer. Use for any non-trivial medical knowledge question.",
    schema: z.object({
      query: z.string().describe("The medical question to route to specialists"),
    }),
  },
);
