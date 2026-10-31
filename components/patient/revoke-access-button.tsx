"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function RevokeAccessButton({ grantId }: { grantId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);

  async function revoke() {
    setBusy(true);
    const response = await fetch(`/api/care-access/${grantId}`, {
      method: "DELETE",
    });
    setBusy(false);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Failed to revoke access");
      return;
    }

    toast.success("Access revoked");
    router.refresh();
  }

  if (!confirming) {
    return (
      <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
        Revoke
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant="destructive"
        size="sm"
        onClick={() => void revoke()}
        disabled={busy}
      >
        {busy ? "Revoking..." : "Confirm"}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(false)}
        disabled={busy}
      >
        Keep
      </Button>
    </div>
  );
}
