"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SendHorizonal, Loader2, Pill, FlaskConical, FileCheck2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function RecommendationForm({ patientId }: { patientId: string }) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);
  const [kind, setKind] = React.useState("test");
  const [details, setDetails] = React.useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!details.trim()) {
      toast.error("Please provide clinical instructions or dosage details.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/clinician/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          kind,
          details: details.trim(),
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || "Failed to submit recommendation.");
      }

      toast.success("Recommendation successfully sent to the patient's portal!");
      setDetails("");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error sending recommendation";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="glass-panel-strong border-white/10 shadow-2xl h-fit">
      <CardHeader className="space-y-1.5 pb-4">
        <CardTitle className="text-base font-bold text-white flex items-center gap-2">
          <FileCheck2 className="size-4 text-indigo-400" />
          Send Prescription or Test Order
        </CardTitle>
        <CardDescription className="text-slate-400 text-xs">
          Prescribed advice and required laboratory tests appear immediately in the patient&apos;s chart.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="kind" className="text-xs">
              Recommendation Category
            </Label>
            <Select
              id="kind"
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              disabled={submitting}
              className="text-xs"
            >
              <option value="test">Diagnostic Assessment / Lab Test</option>
              <option value="medication">Pharmacotherapy / Prescription</option>
              <option value="therapy">Therapeutic Protocol / Lifestyle</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="details" className="text-xs">
              Clinical Instructions & Specifics
            </Label>
            <Textarea
              id="details"
              name="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              required
              rows={5}
              placeholder={
                kind === "medication"
                  ? "e.g. Sertraline 50mg PO QD in the morning after food for 4 weeks. Monitor for initial nausea."
                  : "e.g. Complete Comprehensive Metabolic Panel (CMP), Thyroid Panel (TSH, Free T4), and GAD-7 assessment."
              }
              disabled={submitting}
              className="text-xs resize-none"
            />
          </div>

          <Button
            type="submit"
            className="w-full font-semibold gradient-primary text-white shadow-lg shadow-indigo-500/25"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" /> Dispatching Order...
              </>
            ) : (
              <span className="flex items-center gap-1.5">
                <SendHorizonal className="size-4" /> Send Recommendation
              </span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
