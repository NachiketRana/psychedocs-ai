import * as React from "react";
import { RoleNav } from "@/components/role-nav";
import { MorphBackground } from "@/components/morph-background";
import { requireRole } from "@/lib/auth/authorize";

export default async function ClinicianLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireRole(["doctor"]);

  return (
    <div className="relative flex min-h-svh bg-background text-foreground">
      <MorphBackground />
      <RoleNav role="doctor" userName={session.profile.full_name} />
      <main className="relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 md:p-8 space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
}
