import type { AppRole, DoctorStatus } from "@/lib/auth/roles";
import { APP_ROLES, DOCTOR_STATUSES } from "@/lib/auth/roles";
import type { AuthSession, UserProfile } from "@/lib/auth/types";
import { createClient } from "@/lib/supabase/server";

function parseRole(value: unknown): AppRole {
  if (typeof value === "string" && APP_ROLES.includes(value as AppRole)) {
    return value as AppRole;
  }

  return "patient";
}

function parseDoctorStatus(value: unknown): DoctorStatus {
  if (
    typeof value === "string" &&
    DOCTOR_STATUSES.includes(value as DoctorStatus)
  ) {
    return value as DoctorStatus;
  }

  return "not_applicable";
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  let { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role, doctor_status, specialization, license_number, is_active, created_at, updated_at",
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    await supabase.rpc("ensure_user_profile");
    const retry = await supabase
      .from("profiles")
      .select(
        "id, full_name, role, doctor_status, specialization, license_number, is_active, created_at, updated_at",
      )
      .eq("id", user.id)
      .single();
    profile = retry.data;
    profileError = retry.error;
  }

  if (profileError || !profile) {
    return null;
  }

  if (!profile.is_active) {
    return null;
  }

  const userProfile: UserProfile = {
    id: profile.id,
    email: user.email ?? "",
    full_name: profile.full_name,
    role: parseRole(profile.role),
    doctor_status: parseDoctorStatus(profile.doctor_status),
    specialization: profile.specialization,
    license_number: profile.license_number,
    is_active: profile.is_active,
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  };

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: userProfile,
  };
}
