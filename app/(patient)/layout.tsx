import { RoleNav } from "@/components/role-nav";
import { requireRole } from "@/lib/auth/authorize";

export default async function PatientLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireRole(["patient"]);

  return (
    <div className="flex min-h-svh">
      <RoleNav role="patient" userName={session.profile.full_name} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl p-6 md:p-10">{children}</div>
      </main>
    </div>
  );
}
