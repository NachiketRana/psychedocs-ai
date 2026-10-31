import * as React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, ArrowRight, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function ClinicianPatientsPage() {
  const session = await getAuthSession();
  if (!session) {
    redirect("/login?next=/clinician/patients");
  }

  const supabase = await createClient();

  const { data: grants } = await supabase
    .from("care_access")
    .select(
      "id, granted_at, patient:patients!care_access_patient_id_fkey(id, display_name, date_of_birth)"
    )
    .eq("doctor_id", session.userId)
    .eq("status", "active")
    .order("granted_at", { ascending: false });

  const rows = (grants ?? [])
    .map((g) => ({
      grantId: g.id,
      grantedAt: g.granted_at,
      patient: Array.isArray(g.patient) ? g.patient[0] : g.patient,
    }))
    .filter((r) => r.patient);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients Under Active Care"
        description="Patients who have actively shared their medical charts and intake diagnostic history with your practice."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="size-8 text-slate-500" />}
          title="No Active Patients Yet"
          description="Patients appear in your roster once they book an appointment or provision care clearance."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Date of Birth</TableHead>
              <TableHead>Access Granted</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.grantId}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar name={row.patient!.display_name} className="size-9 bg-slate-800" />
                    <span className="font-semibold text-white">
                      {row.patient!.display_name || "Patient Record"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-slate-300">
                  {row.patient!.date_of_birth
                    ? new Date(row.patient!.date_of_birth).toLocaleDateString()
                    : "—"}
                </TableCell>
                <TableCell className="text-slate-300">
                  {new Date(row.grantedAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild size="sm" className="gradient-primary text-white text-xs">
                    <Link
                      href={`/clinician/patients/${row.patient!.id}`}
                      className="inline-flex items-center gap-1.5"
                    >
                      Open Chart <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
