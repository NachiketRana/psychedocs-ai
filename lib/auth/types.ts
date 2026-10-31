import type { AppRole, DoctorStatus } from "@/lib/auth/roles";

export type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  doctor_status: DoctorStatus;
  specialization: string | null;
  license_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AuthSession = {
  userId: string;
  email: string;
  profile: UserProfile;
};
