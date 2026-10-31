import * as React from "react";
import { UserCheck, ShieldCheck } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ReviewCard, type DoctorApplication } from "@/components/admin/review-card";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCliniciansPage() {
  const supabase = await createClient();

  const { data: verifications } = await supabase
    .from("doctor_verifications")
    .select(
      "id, doctor_id, license_number, license_document_url, id_proof_url, status, submitted_at, doctor:profiles!doctor_verifications_doctor_id_fkey(full_name, specialization)"
    )
    .eq("status", "pending")
    .order("submitted_at", { ascending: true });

  const applications: DoctorApplication[] = (verifications ?? []).map((verif) => {
    const doctor = Array.isArray(verif.doctor) ? verif.doctor[0] : verif.doctor;
    return {
      id: verif.id,
      doctorId: verif.doctor_id,
      licenseNumber: verif.license_number,
      licenseDocumentUrl: verif.license_document_url,
      idProofUrl: verif.id_proof_url,
      submittedAt: verif.submitted_at,
      doctorName: doctor?.full_name || "Applicant Clinician",
      specialization: doctor?.specialization || null,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clinician Verification & Credentialing Queue"
        description="Verify medical licenses, national registration credentials, and identification proofs before approving clinician workspace clearance."
      />

      {applications.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="size-8 text-emerald-400" />}
          title="All Applications Verified"
          description="There are currently no doctor credentialing applications pending administrative review."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <ReviewCard key={application.id} application={application} />
          ))}
        </div>
      )}
    </div>
  );
}
