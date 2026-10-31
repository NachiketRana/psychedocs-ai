"use client";

import { CalendarX2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Appointment = {
  id: string;
  scheduled_at: string;
  status: string;
  doctorName: string;
  doctorSpecialization: string | null;
};

const STATUS_VARIANT: Record<string, "secondary" | "success" | "destructive" | "warning"> = {
  scheduled: "secondary",
  completed: "success",
  cancelled: "destructive",
  no_show: "warning",
};

export function AppointmentList({
  appointments,
}: {
  appointments: Appointment[];
}) {
  const router = useRouter();
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  async function cancel(id: string) {
    setCancellingId(id);
    const response = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    setCancellingId(null);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Could not cancel appointment");
      return;
    }

    toast.success("Appointment cancelled");
    router.refresh();
  }

  if (appointments.length === 0) {
    return (
      <EmptyState
        icon={<CalendarX2 className="size-6" />}
        title="No appointments yet"
        description="Your booked sessions will show up here."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Clinician</TableHead>
          <TableHead>When</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {appointments.map((appointment) => (
          <TableRow key={appointment.id}>
            <TableCell>
              <p className="font-medium">{appointment.doctorName}</p>
              {appointment.doctorSpecialization ? (
                <p className="text-xs text-muted-foreground">
                  {appointment.doctorSpecialization}
                </p>
              ) : null}
            </TableCell>
            <TableCell>
              {new Date(appointment.scheduled_at).toLocaleString()}
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANT[appointment.status] ?? "secondary"}>
                {appointment.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {appointment.status === "scheduled" ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void cancel(appointment.id)}
                  disabled={cancellingId === appointment.id}
                >
                  {cancellingId === appointment.id ? "Cancelling..." : "Cancel"}
                </Button>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
