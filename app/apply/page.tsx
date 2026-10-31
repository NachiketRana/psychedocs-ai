import { ArrowLeft, Stethoscope } from "lucide-react";
import Link from "next/link";

import { ApplyForm } from "@/components/apply-form";

export default function ApplyPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center gap-6 p-6">
      <div>
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to dashboard
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Stethoscope className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold">Apply as a clinician</h1>
            <p className="text-sm text-muted-foreground">
              Submit your license for verification. An admin reviews every
              application before access is granted.
            </p>
          </div>
        </div>
      </div>
      <ApplyForm />
    </main>
  );
}
