import * as React from "react";
import { redirect } from "next/navigation";
import { ClipboardList, Pill, FlaskConical, Stethoscope } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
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

export default async function ClinicianRecommendationsPage() {
  const session = await getAuthSession();
  if (!session) {
    redirect("/login?next=/clinician/recommendations");
  }

  const supabase = await createClient();

  const { data: recommendations } = await supabase
    .from("clinician_recommendations")
    .select(
      "id, kind, details, status, created_at, patient:patients!clinician_recommendations_patient_id_fkey(display_name)"
    )
    .eq("doctor_id", session.userId)
    .order("created_at", { ascending: false });

  const list = recommendations ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispatched Recommendations & Prescriptions"
        description="Audit log of all pharmacotherapy orders, psychometric assessments, and lab tests issued across your patients."
      />

      {list.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-8 text-slate-500" />}
          title="No Recommendations Issued"
          description="Open an individual patient chart from your roster to prescribe medications or request laboratory panels."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Instructions & Specifics</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Issued At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((rec) => {
              const patient = Array.isArray(rec.patient) ? rec.patient[0] : rec.patient;
              const isMedication = rec.kind === "medication";
              return (
                <TableRow key={rec.id}>
                  <TableCell className="font-semibold text-white">
                    {patient?.display_name || "Patient Record"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize text-xs flex items-center gap-1 w-fit">
                      {isMedication ? <Pill className="size-3 text-purple-400" /> : <FlaskConical className="size-3 text-sky-400" />}
                      <span>{rec.kind}</span>
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="line-clamp-2 text-xs text-slate-300 leading-relaxed">
                      {rec.details}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={rec.status === "completed" ? "success" : "secondary"} className="text-[10px] uppercase font-bold">
                      {rec.status || "active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-xs text-slate-400">
                    {new Date(rec.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
