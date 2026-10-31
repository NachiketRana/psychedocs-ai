import { ShieldAlert } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/15 shadow-lg shadow-destructive/10">
        <ShieldAlert className="size-8 text-destructive" />
      </span>
      <div>
        <h1 className="gradient-text text-3xl font-bold">Access denied</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Your account doesn&apos;t have permission to view this page.
        </p>
      </div>
      <Button variant="outline" size="sm">
        <Link href="/">Go to your dashboard</Link>
      </Button>
    </main>
  );
}
