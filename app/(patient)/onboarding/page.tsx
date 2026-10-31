import { FileText, Image as ImageIcon, Mic } from "lucide-react";

import { OnboardingForm } from "@/components/patient/onboarding-form";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const KIND_ICON: Record<string, React.ReactNode> = {
  image: <ImageIcon className="size-4" />,
  voice: <Mic className="size-4" />,
  text: <FileText className="size-4" />,
};

export default async function OnboardingPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", session!.userId)
    .single();

  const { data: reports } = await supabase
    .from("intake_reports")
    .select("id, kind, url, transcript, created_at")
    .eq("patient_id", patient?.id ?? "")
    .order("created_at", { ascending: true });

  return (
    <>
      <PageHeader
        title="Health records & history"
        description="A one-time context dump: share past diagnostic reports as photos, voice notes, or text so your care team starts fully informed."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <OnboardingForm />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">What you&apos;ve shared</CardTitle>
            <CardDescription>
              Submitted records are locked for safety and can&apos;t be edited or
              deleted.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(reports?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing uploaded yet.
              </p>
            ) : (
              reports!.map((report) => (
                <div
                  key={report.id}
                  className="flex items-start gap-3 rounded-lg border border-border px-4 py-3"
                >
                  <span className="mt-0.5 text-muted-foreground">
                    {KIND_ICON[report.kind]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{report.kind}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {report.transcript ? (
                      <p className="mt-1 line-clamp-3 text-sm">
                        {report.transcript}
                      </p>
                    ) : null}
                    {report.url ? (
                      <a
                        href={report.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-sm text-primary hover:underline"
                      >
                        View file
                      </a>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
