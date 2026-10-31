import * as React from "react";
import Link from "next/link";
import {
  Users,
  Stethoscope,
  UserCheck,
  CalendarDays,
  ShieldCheck,
  Activity,
  ArrowRight,
  FileText,
  AlertTriangle,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [
    patientsRes,
    doctorsRes,
    pendingRes,
    appointmentsRes,
    activeGrantsRes,
    intakeRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "patient"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "doctor")
      .eq("doctor_status", "approved"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "doctor")
      .eq("doctor_status", "pending"),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("care_access")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("intake_reports")
      .select("id", { count: "exact", head: true }),
  ]);

  const pendingCount = pendingRes.count ?? 0;

  const stats = [
    { label: "Registered Patients", value: patientsRes.count ?? 0, icon: Users, color: "text-indigo-400" },
    { label: "Approved Clinicians", value: doctorsRes.count ?? 0, icon: Stethoscope, color: "text-emerald-400" },
    { label: "Pending Approvals", value: pendingCount, icon: UserCheck, color: pendingCount > 0 ? "text-amber-400" : "text-slate-400" },
    { label: "Total Consultations", value: appointmentsRes.count ?? 0, icon: CalendarDays, color: "text-sky-400" },
    { label: "Active Care Grants", value: activeGrantsRes.count ?? 0, icon: ShieldCheck, color: "text-purple-400" },
    { label: "Ingested Diagnostic Reports", value: intakeRes.count ?? 0, icon: FileText, color: "text-rose-400" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrative Console & System Health"
        description="Platform-wide clinical operations, identity verification queues, security compliance, and activity telemetry."
      />

      {/* Pending Applications Alert Banner */}
      {pendingCount > 0 && (
        <Card className="border-amber-500/30 bg-amber-950/20 backdrop-blur-md">
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base text-amber-200 flex items-center gap-2">
                <AlertTriangle className="size-5 text-amber-400" />
                {pendingCount} Clinician Application{pendingCount === 1 ? "" : "s"} Awaiting Verification
              </CardTitle>
              <CardDescription className="text-slate-300 text-xs mt-0.5">
                Doctors cannot inspect patient records or conduct consultations until medical credentials are authenticated.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="gradient-primary text-white text-xs font-semibold shrink-0 shadow-md">
              <Link href="/admin/clinicians" className="flex items-center gap-1.5">
                Review Verification Queue <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
        </Card>
      )}

      {/* 6 Platform Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="glass-panel border-white/10 hover-lift">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</p>
                  <h3 className="text-2xl font-bold text-white mt-1">{stat.value}</h3>
                </div>
                <div className={`size-12 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-center ${stat.color}`}>
                  <Icon className="size-6" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Operational Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass-panel-strong border-white/10 shadow-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-400" />
              Security & Compliance Posture
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              System governance status across health data partitions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-300">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-white/5">
              <span>Row-Level Security (RLS)</span>
              <span className="font-semibold text-emerald-400">Enforced & Active</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-white/5">
              <span>Deterministic Crisis Safeguards</span>
              <span className="font-semibold text-emerald-400">Active</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-white/5">
              <span>Care Access Sovereignty</span>
              <span className="font-semibold text-emerald-400">Patient-Revocable</span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel-strong border-white/10 shadow-xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="size-4 text-sky-400" />
              Quick Administrative Actions
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              Navigate to critical admin workflows.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild variant="outline" className="w-full justify-between border-white/10 text-xs text-slate-200 hover:text-white">
              <Link href="/admin/clinicians">
                <span>Manage Clinician Approvals</span>
                <ArrowRight className="size-3.5 text-indigo-400" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between border-white/10 text-xs text-slate-200 hover:text-white">
              <Link href="/dashboard">
                <span>Preview Patient Portal Experience</span>
                <ArrowRight className="size-3.5 text-indigo-400" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
