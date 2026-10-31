export const APP_ROLES = ["patient", "doctor", "admin"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const DOCTOR_STATUSES = [
  "not_applicable",
  "pending",
  "approved",
  "rejected",
] as const;

export type DoctorStatus = (typeof DOCTOR_STATUSES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  patient: "Patient",
  doctor: "Doctor",
  admin: "Admin",
};

export const PERMISSIONS = {
  "dashboard:view": ["patient", "doctor", "admin"],
  "doctor:apply": ["patient"],
  "appointments:book": ["patient"],
  "appointments:manage": ["doctor", "admin"],
  "access:revoke": ["patient"],
  "patients:view_with_access": ["doctor", "admin"],
  "admin:review_doctors": ["admin"],
  "admin:users": ["admin"],
} as const;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(role: AppRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly AppRole[]).includes(role);
}

export function hasAnyRole(role: AppRole, allowed: AppRole[]): boolean {
  return allowed.includes(role);
}

export function isApprovedDoctor(
  role: AppRole,
  doctorStatus: DoctorStatus,
): boolean {
  return role === "doctor" && doctorStatus === "approved";
}

// Routes gated purely by role. Doctor-approval gating (pending/rejected) is
// handled separately in middleware since it depends on doctor_status too.
export const ROUTE_ACCESS: Record<string, AppRole[]> = {
  "/dashboard": ["patient"],
  "/onboarding": ["patient"],
  "/chat": ["patient"],
  "/appointments": ["patient"],
  "/my-doctors": ["patient"],
  "/recommendations": ["patient"],
  "/apply": ["patient"],
  "/clinician": ["doctor"],
  "/admin": ["admin"],
};

export function canAccessRoute(pathname: string, role: AppRole): boolean {
  const match = Object.entries(ROUTE_ACCESS).find(
    ([route]) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!match) {
    return true;
  }

  return match[1].includes(role);
}
