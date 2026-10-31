"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Doctor = {
  id: string;
  full_name: string | null;
  specialization: string | null;
};

export function BookingForm({ doctors }: { doctors: Doctor[] }) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    const scheduledAtLocal = String(formData.get("scheduledAt") ?? "");
    if (!scheduledAtLocal) return;

    setSubmitting(true);
    const response = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doctorId: String(formData.get("doctorId") ?? ""),
        scheduledAt: new Date(scheduledAtLocal).toISOString(),
      }),
    });
    setSubmitting(false);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Booking failed");
      return;
    }

    toast.success("Appointment booked");
    form.reset();
    router.refresh();
  }

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="text-base">Book an appointment</CardTitle>
        <CardDescription>
          {doctors.length === 0
            ? "No approved clinicians are available yet."
            : "Choose a clinician and a time that works for you."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="doctorId">Clinician</Label>
            <Select id="doctorId" name="doctorId" required disabled={doctors.length === 0}>
              <option value="">Select a clinician</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.full_name ?? "Clinician"}
                  {doctor.specialization ? ` — ${doctor.specialization}` : ""}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduledAt">Date & time</Label>
            <Input
              id="scheduledAt"
              name="scheduledAt"
              type="datetime-local"
              required
              disabled={doctors.length === 0}
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={submitting || doctors.length === 0}
          >
            {submitting ? "Booking..." : "Book appointment"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
