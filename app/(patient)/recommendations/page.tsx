import { ClipboardList, FlaskConical, Pill } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function RecommendationsPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session!.userId)
    .single();

  const { data: recommendations } = await supabase
    .from("clinician_recommendations")
    .select(
      "id, kind, details, status, created_at, doctor:profiles!clinician_recommendations_doctor_id_fkey(full_name, specialization)",
    )
    .eq("patient_id", patient?.id ?? "")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeader
        title="Tests & medications"
        description="What your doctors have prescribed or requested, delivered straight to you."
      />

      {(recommendations?.length ?? 0) === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title="Nothing here yet"
          description="After a consultation, tests and medications your clinician sends will appear here."
        />
      ) : (
        <div className="space-y-4">
          {recommendations!.map((recommendation) => {
            const doctor = Array.isArray(recommendation.doctor)
              ? recommendation.doctor[0]
              : recommendation.doctor;
            return (
              <Card key={recommendation.id}>
                <CardContent className="flex items-start gap-4 p-5">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    {recommendation.kind === "medication" ? (
                      <Pill className="size-4" />
                    ) : (
                      <FlaskConical className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{recommendation.kind}</Badge>
                      <span className="text-xs text-muted-foreground">
                        from {doctor?.full_name ?? "your clinician"} ·{" "}
                        {new Date(recommendation.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm">
                      {recommendation.details}
                    </p>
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
