import { z } from "zod";

const DEFAULT_MODEL_ID = process.env.CURSOR_MODEL_ID ?? "composer-2.5";

export function isCursorConfigured(): boolean {
  return Boolean(process.env.CURSOR_API_KEY);
}

function requireApiKey(): string {
  const key = process.env.CURSOR_API_KEY;
  if (!key) {
    throw new Error(
      "CURSOR_API_KEY is not set. Add it to .env.local (Cursor Dashboard → Integrations).",
    );
  }
  return key;
}

async function getAgent() {
  const { Agent } = await import("@cursor/sdk");
  return Agent;
}

export async function runCursorPrompt(prompt: string): Promise<string> {
  const Agent = await getAgent();
  const result = await Agent.prompt(prompt, {
    apiKey: requireApiKey(),
    model: { id: DEFAULT_MODEL_ID },
    local: { cwd: process.cwd(), settingSources: [] },
  });
  if (result.status !== "finished") {
    throw new Error(
      `Cursor run did not finish (status=${result.status}, id=${result.id}).`,
    );
  }
  return result.result ?? "";
}

function extractJsonBlock(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.search(/[[{]/);
  if (start === -1) {
    throw new Error("No JSON found in Cursor response.");
  }
  const open = cleaned[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        return JSON.parse(cleaned.slice(start, i + 1));
      }
    }
  }
  throw new Error("Unbalanced JSON in Cursor response.");
}

export async function runCursorJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const text = await runCursorPrompt(
    `${prompt}\n\nRespond with ONLY valid JSON matching the requested shape. No prose, no markdown code fences.`,
  );
  return schema.parse(extractJsonBlock(text));
}
