"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Home,
  AlertTriangle,
  PhoneCall,
  User,
  ShieldCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

const PATH_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/chat": "AI Symptom Triage",
  "/appointments": "Appointments",
  "/my-doctors": "My Care Team",
  "/onboarding": "Health Records & Intake",
  "/recommendations": "Tests & Medications",
};

export function PatientNavHeader({ userName }: { userName: string | null }) {
  const pathname = usePathname();
  const currentTitle = PATH_TITLES[pathname] ?? "Patient Portal";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-white/10 bg-slate-950/70 px-4 sm:px-6 backdrop-blur-xl">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm font-medium">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 text-slate-400 hover:text-indigo-400 transition-colors"
        >
          <Home className="size-4" />
          <span className="hidden sm:inline">Patient Portal</span>
        </Link>
        <ChevronRight className="size-3.5 text-slate-600" />
        <span className="text-white font-semibold truncate max-w-[160px] sm:max-w-none">
          {currentTitle}
        </span>
      </nav>

      {/* Quick Crisis Button & User Menu */}
      <div className="flex items-center gap-3">
        <a
          href="tel:112"
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/70 border border-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-900/60 transition-all shadow-sm"
          title="Immediate emergency crisis assistance"
        >
          <AlertTriangle className="size-3.5 text-rose-400 animate-pulse" />
          <span className="hidden md:inline">Crisis Hotline: </span>
          <span>112 / 988</span>
        </a>

        <div className="flex items-center gap-2 pl-2 border-l border-white/10">
          <Avatar name={userName} className="size-8 text-xs" />
          <div className="hidden lg:block text-left leading-tight">
            <p className="text-xs font-bold text-white truncate max-w-[120px]">
              {userName ?? "Patient"}
            </p>
            <span className="text-[10px] text-indigo-400 flex items-center gap-0.5">
              <ShieldCheck className="size-2.5" /> Verified Patient
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
