/* End-to-end test of the medical specialist orchestrator.
   Run: npx tsx scripts/test-orchestrator.ts */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

for (const line of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && match[2] && !process.env[match[1]]) {
    process.env[match[1]] = match[2].trim();
  }
}

async function main() {
  const { askMedicalOrchestrator } = await import("../lib/langgraph/orchestrator");
  const query = "What are the common side effects of sertraline in teenagers?";
  console.log(`QUERY: ${query}\n`);
  const start = Date.now();
  const result = await askMedicalOrchestrator(query);
  console.log(`Completed in ${Math.round((Date.now() - start) / 1000)}s`);
  console.log(`Specialties consulted: ${result.specialtiesConsulted.join(", ")}`);
  for (const f of result.findings) {
    console.log(`\n--- ${f.title} (${f.sources.length} sources) ---`);
    console.log(`Sub-question: ${f.subQuestion}`);
    console.log(f.answer.slice(0, 400));
  }
  console.log(`\n=== FINAL ANSWER ===\n${result.answer.slice(0, 800)}`);
}

void main();
