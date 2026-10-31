import {
  canAccessRoute,
  hasAnyRole,
  hasPermission,
  isApprovedDoctor,
  type AppRole,
  type Permission,
} from "@/lib/auth/roles";
import { getAuthSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export async function requireAuth() {
  const session = await getAuthSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireRole(allowed: AppRole[]) {
  const session = await requireAuth();

  if (!hasAnyRole(session.profile.role, allowed)) {
    redirect("/unauthorized");
  }

  return session;
}

export async function requirePermission(permission: Permission) {
  const session = await requireAuth();

  if (!hasPermission(session.profile.role, permission)) {
    redirect("/unauthorized");
  }

  return session;
}

export async function requireRouteAccess(pathname: string) {
  const session = await requireAuth();

  if (!canAccessRoute(pathname, session.profile.role)) {
    redirect("/unauthorized");
  }

  return session;
}

// Doctor accounts only gain real access after admin approval.
export async function requireApprovedDoctor() {
  const session = await requireAuth();

  if (session.profile.role !== "doctor") {
    redirect("/unauthorized");
  }

  if (!isApprovedDoctor(session.profile.role, session.profile.doctor_status)) {
    redirect("/clinician/pending");
  }

  return session;
}
