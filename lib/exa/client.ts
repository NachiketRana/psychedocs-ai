import Exa from "exa-js";

let client: Exa | null = null;

export function isExaConfigured(): boolean {
  return Boolean(process.env.EXA_API_KEY);
}

export function getExa(): Exa {
  const key = process.env.EXA_API_KEY;
  if (!key) {
    throw new Error(
      "EXA_API_KEY is not set. Add it to .env.local (get a key at https://dashboard.exa.ai/api-keys).",
    );
  }
  if (!client) {
    client = new Exa(key);
  }
  return client;
}

export type MedicalSource = {
  title: string;
  url: string;
  snippet: string;
  publishedDate?: string;
};

const SNIPPET_LIMIT = 1200;

export async function exaMedicalSearch(
  query: string,
  opts: { numResults?: number; includeDomains?: string[]; category?: "research paper" } = {},
): Promise<MedicalSource[]> {
  const exa = getExa();
  const response = await exa.searchAndContents(query, {
    numResults: opts.numResults ?? 6,
    includeDomains: opts.includeDomains,
    category: opts.category as any,
    text: true,
  });
  return response.results.map((r) => ({
    title: r.title ?? r.url,
    url: r.url,
    snippet: (r.text ?? "").slice(0, SNIPPET_LIMIT).trim(),
    publishedDate: r.publishedDate ?? undefined,
  }));
}

export async function exaFetch(url: string): Promise<MedicalSource | null> {
  const exa = getExa();
  const response = await exa.getContents([url], { text: true });
  const r = response.results[0];
  if (!r) return null;
  return {
    title: r.title ?? r.url,
    url: r.url,
    snippet: (r.text ?? "").slice(0, 8000).trim(),
    publishedDate: r.publishedDate ?? undefined,
  };
}

export const TRUSTED_DOMAINS = {
  general: [
    "medlineplus.gov",
    "mayoclinic.org",
    "nih.gov",
    "cdc.gov",
    "who.int",
    "nhs.uk",
  ],
  medication: [
    "dailymed.nlm.nih.gov",
    "drugs.com",
    "rxlist.com",
    "medlineplus.gov",
    "fda.gov",
  ],
  mentalHealth: [
    "nimh.nih.gov",
    "psychiatry.org",
    "medlineplus.gov",
    "mayoclinic.org",
    "who.int",
  ],
  research: [
    "pubmed.ncbi.nlm.nih.gov",
    "ncbi.nlm.nih.gov",
    "cochranelibrary.com",
  ],
} as const;
