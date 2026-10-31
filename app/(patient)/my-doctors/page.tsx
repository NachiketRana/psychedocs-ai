import { Stethoscope } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RevokeAccessButton } from "@/components/patient/revoke-access-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function MyDoctorsPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session!.userId)
    .single();

  const { data: grants } = await supabase
    .from("care_access")
    .select(
      "id, status, granted_at, doctor:profiles!care_access_doctor_id_fkey(id, full_name, specialization)",
    )
    .eq("patient_id", patient?.id ?? "")
    .order("granted_at", { ascending: false });

  const activeGrants = (grants ?? []).filter(
    (grant) => grant.status === "active",
  );

  return (
    <>
      <PageHeader
        title="My doctors"
        description="Clinicians who can currently see your records. You can revoke access at any time."
      />

      {activeGrants.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="size-6" />}
          title="No doctors have access"
          description="When you book an appointment, that clinician gains access to your record until you revoke it."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {activeGrants.map((grant) => {
            const doctor = Array.isArray(grant.doctor)
              ? grant.doctor[0]
              : grant.doctor;
            return (
              <Card key={grant.id}>
                <CardContent className="flex items-center justify-between gap-4 p-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={doctor?.full_name} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {doctor?.full_name ?? "Clinician"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doctor?.specialization ?? "General"} · access since{" "}
                        {new Date(grant.granted_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="success">active</Badge>
                    <RevokeAccessButton grantId={grant.id} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
