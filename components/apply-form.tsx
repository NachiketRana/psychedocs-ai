"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ApplyForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setSubmitting(true);
    const response = await fetch("/api/clinician/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        licenseNumber: String(formData.get("licenseNumber") ?? ""),
        licenseDocumentUrl: String(formData.get("licenseDocumentUrl") ?? ""),
        idProofUrl: String(formData.get("idProofUrl") ?? ""),
        specialization: String(formData.get("specialization") ?? ""),
      }),
    });
    setSubmitting(false);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Application failed");
      return;
    }

    toast.success("Application submitted for review");
    router.push("/clinician/pending");
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="licenseNumber">License number</Label>
            <Input
              id="licenseNumber"
              name="licenseNumber"
              required
              placeholder="e.g. MH-12345"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="specialization">Specialization</Label>
            <Input
              id="specialization"
              name="specialization"
              placeholder="e.g. Clinical Psychology"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="licenseDocumentUrl">License document URL</Label>
            <Input
              id="licenseDocumentUrl"
              name="licenseDocumentUrl"
              type="url"
              required
              placeholder="Link to your license document"
            />
            <p className="text-xs text-muted-foreground">
              Upload your document to a file host and paste the link here.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="idProofUrl">ID proof URL</Label>
            <Input
              id="idProofUrl"
              name="idProofUrl"
              type="url"
              required
              placeholder="Link to a government ID"
            />
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit application"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            After submitting, your account switches to clinician (pending) and
            patient features are paused until an admin decides.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
