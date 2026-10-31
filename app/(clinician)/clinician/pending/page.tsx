import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle, ArrowRight, ShieldAlert, FileText } from "lucide-react";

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

export default async function ClinicianPendingPage() {
  const session = await getAuthSession();
  const supabase = await createClient();

  const status = session?.profile.doctor_status ?? "pending";

  const { data: verification } = await supabase
    .from("doctor_verifications")
    .select("status, rejection_reason, submitted_at, reviewed_at")
    .eq("doctor_id", session?.userId ?? "")
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="mx-auto flex min-h-[65svh] max-w-lg flex-col justify-center py-10">
      <Card className="glass-panel-strong border-white/10 shadow-2xl">
        <CardHeader className="items-center text-center pb-4">
          {status === "approved" ? (
            <div className="size-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2">
              <CheckCircle2 className="size-8" />
            </div>
          ) : status === "rejected" ? (
            <div className="size-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-2">
              <XCircle className="size-8" />
            </div>
          ) : (
            <div className="size-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2">
              <Clock className="size-8 animate-pulse" />
            </div>
          )}

          <CardTitle className="text-xl font-bold text-white">
            {status === "approved"
              ? "Clinician Verification Approved"
              : status === "rejected"
              ? "Verification Not Approved"
              : "Medical Verification in Progress"}
          </CardTitle>

          <CardDescription className="text-slate-300 text-xs max-w-sm mt-1 leading-relaxed">
            {status === "approved"
              ? "Your medical credentials have been authenticated. You now have full clearance to manage patient charts."
              : status === "rejected"
              ? "An administrator reviewed your registration and was unable to authenticate your medical credentials."
              : "Our compliance team is verifying your medical registry number and identity documents against official medical councils."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-center">
          {verification?.submitted_at && (
            <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 text-xs text-slate-400">
              Application submitted on{" "}
              <strong className="text-white">
                {new Date(verification.submitted_at).toLocaleString()}
              </strong>
            </div>
          )}

          {status === "rejected" && verification?.rejection_reason && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 text-left text-xs text-rose-200 space-y-1">
              <p className="font-semibold text-rose-300 flex items-center gap-1.5">
                <ShieldAlert className="size-4" /> Administrative Feedback:
              </p>
              <p className="leading-relaxed">{verification.rejection_reason}</p>
            </div>
          )}

          <div className="pt-2">
            {status === "approved" ? (
              <Button asChild className="w-full gradient-primary text-white font-semibold">
                <Link href="/clinician" className="flex items-center justify-center gap-2">
                  Enter Clinician Workspace <ArrowRight className="size-4" />
                </Link>
              </Button>
            ) : status === "rejected" ? (
              <Button asChild variant="outline" className="w-full border-white/10 text-slate-300 hover:text-white">
                <Link href="/apply" className="flex items-center justify-center gap-2">
                  <FileText className="size-4" /> Re-apply with Corrected Documents
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="w-full border-white/10 text-slate-400 hover:text-white">
                <Link href="/login">Return to Sign In</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
