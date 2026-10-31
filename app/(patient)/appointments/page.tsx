import { PageHeader } from "@/components/page-header";
import { AppointmentList } from "@/components/patient/appointment-list";
import { BookingForm } from "@/components/patient/booking-form";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function AppointmentsPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const [{ data: doctors }, { data: appointments }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, specialization")
      .eq("role", "doctor")
      .eq("doctor_status", "approved")
      .order("full_name", { ascending: true }),
    supabase
      .from("appointments")
      .select(
        "id, scheduled_at, status, doctor:profiles!appointments_doctor_id_fkey(full_name, specialization)",
      )
      .order("scheduled_at", { ascending: false }),
  ]);

  void session;

  const normalizedAppointments = (appointments ?? []).map((appointment) => {
    const doctor = Array.isArray(appointment.doctor)
      ? appointment.doctor[0]
      : appointment.doctor;
    return {
      id: appointment.id as string,
      scheduled_at: appointment.scheduled_at as string,
      status: appointment.status as string,
      doctorName: (doctor?.full_name as string | null) ?? "Clinician",
      doctorSpecialization: (doctor?.specialization as string | null) ?? null,
    };
  });

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Book time with an approved clinician. Booking also grants them access to your record until you revoke it."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <BookingForm doctors={doctors ?? []} />
        <AppointmentList appointments={normalizedAppointments} />
      </div>
    </>
  );
}
