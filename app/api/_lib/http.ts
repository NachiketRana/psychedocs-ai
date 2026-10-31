import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Reads and parses a JSON request body, returning null on malformed input
// instead of throwing so callers can respond with a clean 400.
export async function readJson<T = Record<string, unknown>>(
  request: Request,
): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Validates a YYYY-MM-DD date string and that it is a real calendar date.
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(value);
  return Number.isFinite(time);
}

// Validates a full ISO timestamp (used for appointment scheduling).
export function isIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) {
    return false;
  }
  return Number.isFinite(Date.parse(value));
}
