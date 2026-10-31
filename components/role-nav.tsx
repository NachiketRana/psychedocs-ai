"use client";

import {
  Activity,
  CalendarDays,
  ClipboardList,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const NAV_ITEMS: Record<"patient" | "doctor" | "admin", NavItem[]> = {
  patient: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/chat", label: "AI Symptom Chat", icon: MessageCircle },
    { href: "/onboarding", label: "Health Records", icon: FileText },
    { href: "/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/recommendations", label: "Tests & Medications", icon: ClipboardList },
    { href: "/my-doctors", label: "My Doctors", icon: Stethoscope },
  ],
  doctor: [
    { href: "/clinician", label: "Overview", icon: LayoutDashboard },
    { href: "/clinician/patients", label: "Patients", icon: Users },
    { href: "/clinician/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/clinician/recommendations", label: "Sent Recommendations", icon: ClipboardList },
  ],
  admin: [
    { href: "/admin", label: "Analytics", icon: Activity },
    { href: "/admin/clinicians", label: "Clinician Approvals", icon: UserCheck },
  ],
};

const ROLE_TITLES: Record<"patient" | "doctor" | "admin", string> = {
  patient: "Patient portal",
  doctor: "Clinician workspace",
  admin: "Admin console",
};

export function RoleNav({
  role,
  userName,
}: {
  role: "patient" | "doctor" | "admin";
  userName: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const items = NAV_ITEMS[role];

  return (
    <aside className="glass-panel-strong flex h-svh w-64 shrink-0 flex-col border-r border-border/60 max-md:hidden">
      <div className="border-b border-border/50 px-5 py-5">
        <div className="flex items-center gap-3">
          <span className="gradient-primary flex size-10 items-center justify-center rounded-2xl text-primary-foreground shadow-lg shadow-primary/30">
            <HeartPulse className="size-5" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight">PsycheDocs</p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {ROLE_TITLES[role]}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/clinician" &&
              item.href !== "/admin" &&
              item.href !== "/dashboard" &&
              pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "gradient-primary text-primary-foreground shadow-md shadow-primary/25"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4 transition-transform duration-200 group-hover:scale-110",
                  active && "drop-shadow-sm",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border/50 p-4">
        <div className="glass-panel mb-3 flex items-center gap-3 rounded-xl p-3">
          <Avatar name={userName} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{userName ?? "User"}</p>
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              <ShieldCheck className="size-3 text-primary" />
              {role === "doctor" ? "clinician" : role}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          <LogOut />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
