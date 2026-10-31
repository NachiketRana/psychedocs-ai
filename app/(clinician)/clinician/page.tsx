import * as React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Users,
  CalendarDays,
  ClipboardList,
  AlertTriangle,
  ArrowRight,
  Stethoscope,
  Sparkles,
  ShieldAlert,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function ClinicianDashboardPage() {
  const session = await getAuthSession();
  if (!session) {
    redirect("/login?next=/clinician");
  }

  const supabase = await createClient();

  const [{ data: grants }, upcomingRes, sentRes] = await Promise.all([
    supabase
      .from("care_access")
      .select(
        "id, granted_at, patient:patients!care_access_patient_id_fkey(id, display_name, date_of_birth)"
      )
      .eq("doctor_id", session.userId)
      .eq("status", "active")
      .order("granted_at", { ascending: false }),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", session.userId)
      .eq("status", "scheduled")
      .gte("scheduled_at", new Date().toISOString()),
    supabase
      .from("clinician_recommendations")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", session.userId),
  ]);

  const queue = grants ?? [];

  // Check for any urgent crisis indicators among the doctor's active patients
  const patientIds = queue
    .map((g) => {
      const p = g.patient as unknown as { id: string } | { id: string }[] | null;
      if (!p) return null;
      return Array.isArray(p) ? p[0]?.id : p.id;
    })
    .filter((id): id is string => Boolean(id));

  let urgentAlertsCount = 0;
  if (patientIds.length > 0) {
    const { count } = await supabase
      .from("ai_messages")
      .select("id, ai_conversations!inner(patient_id)", { count: "exact", head: true })
      .in("ai_conversations.patient_id", patientIds)
      .eq("urgency", "urgent");
    urgentAlertsCount = count ?? 0;
  }

  const stats = [
    { label: "Patients Under Care", value: queue.length, icon: Users, color: "text-indigo-400" },
    { label: "Upcoming Appointments", value: upcomingRes.count ?? 0, icon: CalendarDays, color: "text-sky-400" },
    { label: "Urgent Risk Flags", value: urgentAlertsCount, icon: ShieldAlert, color: urgentAlertsCount > 0 ? "text-rose-400" : "text-emerald-400" },
    { label: "Orders & Prescriptions", value: sentRes.count ?? 0, icon: ClipboardList, color: "text-purple-400" },
  ];

  const doctorName = session.profile.full_name || "Doctor";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Clinician Workspace: Dr. ${doctorName}`}
        description="Patient clinical intake queue, triage summaries, psychometric assessment alerts, and scheduled consultations."
      />

      {/* Urgent Alert Warning if high priority flags exist */}
      {urgentAlertsCount > 0 && (
        <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-between gap-3 text-rose-200 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-5 text-rose-400 animate-pulse shrink-0" />
            <span className="text-xs font-medium">
              <strong>Attention:</strong> {urgentAlertsCount} urgent crisis indicator
              {urgentAlertsCount === 1 ? " is" : "s are"} flagged across your patient intake queue.
            </span>
          </div>
          <Button asChild size="sm" variant="destructive" className="text-xs shrink-0">
            <Link href="/clinician/patients">Review Flagged Records</Link>
          </Button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="glass-panel border-white/10 hover-lift">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</p>
                  <h3 className="text-2xl font-bold text-white mt-1">{stat.value}</h3>
                </div>
                <div className={`size-11 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-center ${stat.color}`}>
                  <Icon className="size-6" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Patient Intake Work Queue */}
      <Card className="glass-panel-strong border-white/10 shadow-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <Stethoscope className="size-4 text-indigo-400" />
              Active Patient Work Queue
            </CardTitle>
            <p className="text-xs text-slate-400 mt-0.5">
              Patients who have granted clinical clearance to review diagnostic reports and AI summaries.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-xs text-indigo-400 hover:text-indigo-300">
            <Link href="/clinician/patients">All Patients</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {queue.length === 0 ? (
            <EmptyState
              icon={<Users className="size-8 text-slate-500" />}
              title="No Patients Assigned Yet"
              description="When a patient reserves an appointment or grants clearance, their intake report will appear here."
            />
          ) : (
            queue.map((grant) => {
              const patient = Array.isArray(grant.patient)
                ? grant.patient[0]
                : grant.patient;
              if (!patient) return null;

              return (
                <div
                  key={grant.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl bg-slate-900/60 border border-white/5 hover:border-white/15 transition-all"
                >
                  <div className="flex items-center gap-3.5">
                    <Avatar name={patient.display_name} className="size-10 bg-slate-800" />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {patient.display_name || "Patient Record"}
                      </p>
                      <p className="text-xs text-slate-400">
                        Access granted {new Date(grant.granted_at).toLocaleDateString()}
                        {patient.date_of_birth && ` · Born ${new Date(patient.date_of_birth).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button asChild size="sm" className="gradient-primary text-white text-xs font-semibold shadow-md">
                      <Link href={`/clinician/patients/${patient.id}`} className="flex items-center gap-1.5">
                        Open Chart & AI Intake <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
