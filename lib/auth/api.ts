import { APP_ROLES, isApprovedDoctor, type AppRole } from "@/lib/auth/roles";
import { getAuthSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";

export async function requireApiRole(allowed: AppRole[]) {
  const session = await getAuthSession();

  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }

  if (!allowed.includes(session.profile.role)) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }

  return { error: null, session };
}

export async function requireApiApprovedDoctor() {
  const session = await getAuthSession();

  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }

  if (!isApprovedDoctor(session.profile.role, session.profile.doctor_status)) {
    return {
      error: NextResponse.json(
        { error: "Doctor account not approved" },
        { status: 403 },
      ),
      session: null,
    };
  }

  return { error: null, session };
}

export function parseAppRole(value: unknown): AppRole | null {
  if (typeof value === "string" && APP_ROLES.includes(value as AppRole)) {
    return value as AppRole;
  }

  return null;
}
