import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  FileText,
  MessageCircle,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const STATUS_VARIANT: Record<string, "secondary" | "success" | "destructive" | "warning"> = {
  scheduled: "secondary",
  completed: "success",
  cancelled: "destructive",
  no_show: "warning",
};

export default async function PatientDashboardPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session!.userId)
    .single();

  const [appointments, recommendations, intakeReports] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, scheduled_at, status, doctor:profiles!appointments_doctor_id_fkey(full_name, specialization)",
      )
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(3),
    supabase
      .from("clinician_recommendations")
      .select("id, kind, details, created_at")
      .eq("patient_id", patient?.id ?? "")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("intake_reports")
      .select("id")
      .eq("patient_id", patient?.id ?? "")
      .limit(1),
  ]);

  const hasIntake = (intakeReports.data?.length ?? 0) > 0;
  const firstName =
    session!.profile.full_name?.split(/\s+/)[0] ?? "there";

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        description="Your health overview at a glance."
      />

      {!hasIntake ? (
        <Card className="mb-6 border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4 text-primary" />
              Finish setting up your health context
            </CardTitle>
            <CardDescription>
              Share your past reports and history once, so the AI and your
              future doctors have the full picture.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm">
              <Link href="/onboarding" className="flex items-center gap-1.5">
                Start onboarding <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4 text-primary" />
              Upcoming appointments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(appointments.data?.length ?? 0) === 0 ? (
              <EmptyState
                title="No upcoming appointments"
                description="Book a session with an approved clinician."
                action={
                  <Button variant="outline" size="sm">
                    <Link href="/appointments">Book appointment</Link>
                  </Button>
                }
              />
            ) : (
              appointments.data!.map((appointment) => {
                const doctor = Array.isArray(appointment.doctor)
                  ? appointment.doctor[0]
                  : appointment.doctor;
                return (
                  <div
                    key={appointment.id}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {doctor?.full_name ?? "Clinician"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(appointment.scheduled_at).toLocaleString()}
                      </p>
                    </div>
                    <Badge variant={STATUS_VARIANT[appointment.status] ?? "secondary"}>
                      {appointment.status}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="size-4 text-primary" />
              Latest from your doctors
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(recommendations.data?.length ?? 0) === 0 ? (
              <EmptyState
                title="Nothing yet"
                description="Tests and medications your doctor sends will appear here."
              />
            ) : (
              recommendations.data!.map((recommendation) => (
                <div
                  key={recommendation.id}
                  className="rounded-lg border border-border px-4 py-3"
                >
                  <div className="mb-1 flex items-center gap-2">
                    <Badge variant="outline">{recommendation.kind}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(recommendation.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm">{recommendation.details}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="size-4 text-primary" />
            Not feeling your best?
          </CardTitle>
          <CardDescription>
            Talk through your symptoms with the AI assistant. It listens,
            helps you organize what you&apos;re experiencing, and guides you to
            the right next step.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button size="sm">
            <Link href="/chat" className="flex items-center gap-1.5">
              Start a conversation <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
