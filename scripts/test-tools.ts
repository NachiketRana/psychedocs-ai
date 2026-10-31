/* Smoke test for PsycheDocs AI layers: env, deterministic tools, Exa, Cursor LLM, Cloudinary.
   Run: npx tsx scripts/test-tools.ts */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Load .env.local before importing clients
for (const line of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && match[2] && !process.env[match[1]]) {
    process.env[match[1]] = match[2].trim();
  }
}

const results: { name: string; ok: boolean; detail: string }[] = [];

function record(name: string, ok: boolean, detail: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} | ${name} | ${detail}`);
}

async function testDeterministicTools() {
  const { runPsychometricScoring, detectRiskSignals } = await import(
    "../lib/langgraph/tools/ingestion"
  );
  const score = (await runPsychometricScoring.invoke({
    instrument: "PHQ-9",
    items: [
      { instrument: "PHQ-9", itemNumber: 1, response: 3 },
      { instrument: "PHQ-9", itemNumber: 2, response: 3 },
      { instrument: "PHQ-9", itemNumber: 9, response: 1 },
    ],
  })) as { total: number; severity: string; criticalItemsPositive: number[] };
  const scoringOk =
    score.total === 7 && score.criticalItemsPositive.includes(9);
  record(
    "run_psychometric_scoring",
    scoringOk,
    `total=${score.total} severity=${score.severity} criticalPositive=[${score.criticalItemsPositive}]`,
  );

  const risk = (await detectRiskSignals.invoke({
    text: "Sometimes I feel hopeless and think about ending my life.",
  })) as { severity: string; escalate: boolean; protocol: string | null };
  record(
    "detect_risk_signals",
    risk.escalate && risk.severity === "critical",
    `severity=${risk.severity} escalate=${risk.escalate} protocol=${risk.protocol}`,
  );

  const { attachSourceCitations } = await import(
    "../lib/langgraph/tools/clinician"
  );
  const citations = (await attachSourceCitations.invoke({
    claims: ["Patient reports insomnia"],
    sourceText:
      "The patient has been anxious. She reports insomnia lasting three months. Appetite is normal.",
  })) as { claim: string; sourceText: string }[];
  record(
    "attach_source_citations",
    citations[0]?.sourceText.includes("insomnia"),
    `matched="${citations[0]?.sourceText}"`,
  );
}

async function testExa() {
  const { exaMedicalSearch } = await import("../lib/exa/client");
  const sources = await exaMedicalSearch(
    "common side effects of sertraline",
    { numResults: 3 },
  );
  record(
    "exa_medical_search",
    sources.length > 0 && Boolean(sources[0].url),
    `got ${sources.length} sources; first: ${sources[0]?.url ?? "none"}`,
  );
}

async function testCursor() {
  const { Cursor, Agent } = await import("@cursor/sdk");
  const models = await Cursor.models.list({
    apiKey: process.env.CURSOR_API_KEY!,
  });
  const ids = models.map((m: { id: string }) => m.id);
  const configured = process.env.CURSOR_MODEL_ID ?? "composer-2.5";
  const modelValid = ids.includes(configured);
  record(
    "cursor_api_key + model list",
    ids.length > 0,
    `key OK, ${ids.length} models available. Configured "${configured}" ${modelValid ? "is VALID" : `NOT FOUND — available: ${ids.slice(0, 8).join(", ")}…`}`,
  );

  const modelToUse = modelValid ? configured : ids.includes("composer-2.5") ? "composer-2.5" : ids[0];
  const start = Date.now();
  const run = await Agent.prompt(
    "Reply with exactly the single word: OK",
    {
      apiKey: process.env.CURSOR_API_KEY!,
      model: { id: modelToUse },
      local: { cwd: process.cwd(), settingSources: [] },
    },
  );
  record(
    "cursor_llm_prompt",
    run.status === "finished" && Boolean(run.result),
    `model=${modelToUse} status=${run.status} in ${Math.round((Date.now() - start) / 1000)}s, reply="${(run.result ?? "").slice(0, 60)}"`,
  );
}

async function testCloudinary() {
  const { getCloudinary } = await import("../lib/cloudinary/client");
  const cloudinary = getCloudinary();
  const ping = (await cloudinary.api.ping()) as { status: string };
  record("cloudinary_ping", ping.status === "ok", `status=${ping.status}`);
}

async function main() {
  console.log("=== PsycheDocs tool smoke test ===\n");
  const suites: [string, () => Promise<void>][] = [
    ["deterministic", testDeterministicTools],
    ["exa", testExa],
    ["cloudinary", testCloudinary],
    ["cursor", testCursor],
  ];
  for (const [name, fn] of suites) {
    try {
      await fn();
    } catch (err) {
      record(name, false, err instanceof Error ? err.message.slice(0, 300) : String(err));
    }
  }
  const passed = results.filter((r) => r.ok).length;
  console.log(`\n=== ${passed}/${results.length} checks passed ===`);
  process.exit(passed === results.length ? 0 : 1);
}

void main();
