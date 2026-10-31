import * as React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Sparkles,
  FileText,
  Image as ImageIcon,
  Mic,
  Bot,
  User,
  ArrowLeft,
  Calendar,
  AlertTriangle,
  Stethoscope,
  ExternalLink,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RecommendationForm } from "@/components/clinician/recommendation-form";
import { RiskBadge } from "@/components/risk-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const KIND_ICON: Record<string, React.ReactNode> = {
  image: <ImageIcon className="size-4 text-sky-400" />,
  voice: <Mic className="size-4 text-purple-400" />,
  text: <FileText className="size-4 text-indigo-400" />,
};

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const session = await getAuthSession();

  if (!session) {
    redirect(`/login?next=/clinician/patients/${patientId}`);
  }

  const supabase = await createClient();

  // Verify care access clearance
  const { data: access } = await supabase
    .from("care_access")
    .select("id")
    .eq("doctor_id", session.userId)
    .eq("patient_id", patientId)
    .eq("status", "active")
    .maybeSingle();

  if (!access && session.profile.role !== "admin") {
    redirect("/unauthorized");
  }

  // Fetch patient profile
  const { data: patient } = await supabase
    .from("patients")
    .select("id, display_name, date_of_birth, user_id")
    .eq("id", patientId)
    .single();

  if (!patient) {
    notFound();
  }

  // Fetch diagnostic reports, summaries, AI chat logs, and appointments
  const [intakeRes, summaryRes, suggestionsRes, convoRes, appointmentsRes] =
    await Promise.all([
      supabase
        .from("intake_reports")
        .select("id, kind, url, transcript, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false }),
      supabase
        .from("clinical_summaries")
        .select("id, summary, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("diagnostic_suggestions")
        .select("id, suggestions, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("ai_conversations")
        .select("id")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("appointments")
        .select("id, scheduled_at, status")
        .eq("patient_id", patientId)
        .order("scheduled_at", { ascending: false })
        .limit(5),
    ]);

  let chatMessages: {
    id: string;
    role: string;
    content: string;
    urgency: string | null;
    created_at: string;
  }[] = [];

  if (convoRes.data) {
    const { data: messages } = await supabase
      .from("ai_messages")
      .select("id, role, content, urgency, created_at")
      .eq("conversation_id", convoRes.data.id)
      .order("created_at", { ascending: true });
    chatMessages = messages ?? [];
  }

  const latestUrgency =
    [...chatMessages].reverse().find((m) => m.urgency)?.urgency ?? null;

  const suggestionList: string[] = Array.isArray(suggestionsRes.data?.suggestions)
    ? (suggestionsRes.data!.suggestions as unknown[]).map(String)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/clinician/patients"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-3.5" /> Back to Patient Roster
        </Link>
      </div>

      <PageHeader
        title={`Patient Chart: ${patient.display_name || "Patient Record"}`}
        description={
          patient.date_of_birth
            ? `DOB: ${new Date(patient.date_of_birth).toLocaleDateString()} · Patient ID: ${patient.id.slice(0, 8)}`
            : `Patient ID: ${patient.id.slice(0, 8)}`
        }
      >
        <RiskBadge urgency={latestUrgency} />
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        {/* Left Column: Intake, Summaries, and Chats */}
        <div className="space-y-6 min-w-0">
          {/* AI Clinical Intake Summary Card */}
          <Card className="glass-panel-strong border-white/10 shadow-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="size-4 text-indigo-400" />
                Synthesized AI Clinical Intake Summary
              </CardTitle>
              <CardDescription className="text-slate-400 text-xs">
                Generated from multi-modal psychometric intake reports and patient consultation logs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {summaryRes.data ? (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 text-sm leading-relaxed text-slate-200 whitespace-pre-wrap">
                  {summaryRes.data.summary}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  No automated clinical intake summary synthesized yet.
                </p>
              )}

              {suggestionList.length > 0 && (
                <div className="pt-3 border-t border-white/5">
                  <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2">
                    Diagnostic Considerations & Differential Indicators (AI Draft)
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                    {suggestionList.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Deep-Dive Tabs: Intake Reports, Chat Logs, Appointments */}
          <Tabs defaultValue="intake">
            <TabsList className="w-full grid grid-cols-3 mb-4">
              <TabsTrigger value="intake" className="text-xs">
                Intake Reports ({intakeRes.data?.length ?? 0})
              </TabsTrigger>
              <TabsTrigger value="chat" className="text-xs">
                Symptom Chat Logs ({chatMessages.length})
              </TabsTrigger>
              <TabsTrigger value="appointments" className="text-xs">
                Visit History ({appointmentsRes.data?.length ?? 0})
              </TabsTrigger>
            </TabsList>

            {/* Intake Reports Tab */}
            <TabsContent value="intake" className="space-y-3">
              {(intakeRes.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-slate-400 italic p-4 text-center">
                  Patient has not uploaded any past laboratory records or diagnostic images.
                </p>
              ) : (
                intakeRes.data!.map((report) => (
                  <Card key={report.id} className="glass-panel border-white/10">
                    <CardContent className="p-4 flex items-start gap-3">
                      <span className="p-2 rounded-xl bg-slate-800 border border-white/10 shrink-0">
                        {KIND_ICON[report.kind] || <FileText className="size-4" />}
                      </span>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[10px] uppercase font-bold text-slate-300">
                            {report.kind}
                          </Badge>
                          <span className="text-[11px] text-slate-400">
                            {new Date(report.created_at).toLocaleString()}
                          </span>
                        </div>
                        {report.transcript && (
                          <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                            {report.transcript}
                          </p>
                        )}
                        {report.url && (
                          <a
                            href={report.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                          >
                            <span>Inspect Source File</span>
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            {/* AI Symptom Chat Logs Tab */}
            <TabsContent value="chat">
              <div className="space-y-3 p-4 rounded-2xl glass-panel-strong border border-white/10 max-h-[480px] overflow-y-auto">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-4">
                    No recorded symptom triage conversations found for this patient.
                  </p>
                ) : (
                  chatMessages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex", isUser ? "justify-end" : "justify-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-md",
                            isUser
                              ? "bg-indigo-950/80 border border-indigo-500/30 text-indigo-100"
                              : "bg-slate-900/90 border border-white/10 text-slate-200"
                          )}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] text-slate-400 mb-1">
                            <span className="font-semibold uppercase tracking-wider flex items-center gap-1">
                              {isUser ? <User className="size-2.5" /> : <Bot className="size-2.5" />}
                              {msg.role}
                            </span>
                            <RiskBadge urgency={msg.urgency} />
                          </div>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </TabsContent>

            {/* Appointments Tab */}
            <TabsContent value="appointments" className="space-y-2">
              {(appointmentsRes.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-slate-400 italic p-4 text-center">
                  No consultation sessions recorded with this patient.
                </p>
              ) : (
                appointmentsRes.data!.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-xs"
                  >
                    <div className="flex items-center gap-2 text-slate-200">
                      <Calendar className="size-3.5 text-indigo-400" />
                      <span>{new Date(app.scheduled_at).toLocaleString()}</span>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {app.status}
                    </Badge>
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: Prescribe Orders Form */}
        <div className="sticky top-20">
          <RecommendationForm patientId={patient.id} />
        </div>
      </div>
    </div>
  );
}
