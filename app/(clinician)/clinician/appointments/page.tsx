import * as React from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import {
  ClinicianAppointmentList,
  type ClinicianAppointment,
} from "@/components/clinician/appointment-list";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function ClinicianAppointmentsPage() {
  const session = await getAuthSession();
  if (!session) {
    redirect("/login?next=/clinician/appointments");
  }

  const supabase = await createClient();

  const { data: appointments } = await supabase
    .from("appointments")
    .select(
      "id, scheduled_at, status, patient:patients!appointments_patient_id_fkey(display_name)"
    )
    .eq("doctor_id", session.userId)
    .order("scheduled_at", { ascending: false });

  const normalized: ClinicianAppointment[] = (appointments ?? []).map((item) => {
    const patient = Array.isArray(item.patient) ? item.patient[0] : item.patient;
    return {
      id: item.id,
      scheduled_at: item.scheduled_at,
      status: item.status,
      patientName: patient?.display_name || "Patient Record",
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultation Schedule & Appointments"
        description="Review scheduled consultations and update visit statuses (Scheduled, Completed, Cancelled, No Show)."
      />
      <ClinicianAppointmentList appointments={normalized} />
    </div>
  );
}
