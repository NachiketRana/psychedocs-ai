"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  ShieldCheck,
  XCircle,
  FileText,
  BadgeCheck,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export type DoctorApplication = {
  id: string;
  doctorId: string;
  licenseNumber: string;
  licenseDocumentUrl: string | null;
  idProofUrl: string | null;
  submittedAt: string;
  doctorName: string;
  specialization: string | null;
};

export function ReviewCard({ application }: { application: DoctorApplication }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [rejecting, setRejecting] = React.useState(false);
  const [rejectionReason, setRejectionReason] = React.useState("");

  async function handleReview(decision: "approved" | "rejected") {
    if (decision === "rejected" && !rejectionReason.trim()) {
      toast.error("Please provide a rejection explanation for the applicant.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(
        `/api/admin/clinicians/${application.doctorId}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            decision === "rejected"
              ? { decision, rejectionReason: rejectionReason.trim() }
              : { decision }
          ),
        }
      );

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || "Review operation failed.");
      }

      toast.success(
        decision === "approved"
          ? `Dr. ${application.doctorName} successfully approved!`
          : `Application rejected.`
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Review submission error";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="glass-panel-strong border-white/10 shadow-2xl">
      <CardContent className="p-5 sm:p-6 space-y-4">
        {/* Header with Applicant Information and Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
          <div className="flex items-center gap-3.5">
            <Avatar name={application.doctorName} className="size-12 bg-slate-800" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{application.doctorName}</h3>
                <Badge variant="outline" className="text-[10px] text-amber-300 border-amber-500/30">
                  Verification Pending
                </Badge>
              </div>
              <p className="text-xs text-indigo-300">
                {application.specialization || "Clinical Specialization Not Specified"}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Submitted on {new Date(application.submittedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => void handleReview("approved")}
              disabled={busy}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin mr-1" /> : <ShieldCheck className="size-3.5 mr-1" />}
              Approve Clinician
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRejecting((prev) => !prev)}
              disabled={busy}
              className="border-rose-500/30 text-rose-300 hover:bg-rose-950/40 text-xs"
            >
              <XCircle className="size-3.5 mr-1 text-rose-400" />
              {rejecting ? "Hide Form" : "Reject..."}
            </Button>
          </div>
        </div>

        {/* Credential Verification Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-900/60 p-4 rounded-xl border border-white/5">
          <div>
            <span className="text-slate-400 font-medium block mb-1">License Registration</span>
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <BadgeCheck className="size-4 text-indigo-400" />
              <span>{application.licenseNumber}</span>
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-medium block mb-1">Medical License Document</span>
            {application.licenseDocumentUrl ? (
              <a
                href={application.licenseDocumentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 underline font-medium"
              >
                <span>Inspect License File</span>
                <ExternalLink className="size-3" />
              </a>
            ) : (
              <span className="text-slate-500">Not attached</span>
            )}
          </div>

          <div>
            <span className="text-slate-400 font-medium block mb-1">Government ID Proof</span>
            {application.idProofUrl ? (
              <a
                href={application.idProofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 underline font-medium"
              >
                <span>Inspect Identity Proof</span>
                <ExternalLink className="size-3" />
              </a>
            ) : (
              <span className="text-slate-500">Not attached</span>
            )}
          </div>
        </div>

        {/* Rejection Form Drawer */}
        {rejecting && (
          <div className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 animate-in fade-in duration-200">
            <Label htmlFor={`reason-${application.id}`} className="text-xs text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="size-3.5 text-rose-400" />
              Rejection Notice (Communicated to Clinician)
            </Label>
            <Textarea
              id={`reason-${application.id}`}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={2}
              placeholder="e.g. License registration could not be verified in state registry, or ID proof illegible."
              className="text-xs border-rose-500/30 bg-slate-900/80 resize-none text-rose-100 placeholder:text-rose-400/50"
              disabled={busy}
            />
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => void handleReview("rejected")}
                disabled={busy || !rejectionReason.trim()}
                className="text-xs"
              >
                {busy ? <Loader2 className="size-3.5 animate-spin mr-1" /> : null}
                Confirm Rejection
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRejecting(false)}
                disabled={busy}
                className="text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
