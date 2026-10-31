"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarX2, Clock, CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ClinicianAppointment = {
  id: string;
  scheduled_at: string;
  status: string;
  patientName: string;
};

const STATUS_VARIANT: Record<
  string,
  { variant: "secondary" | "success" | "destructive" | "warning"; icon: React.ReactNode; label: string }
> = {
  scheduled: { variant: "secondary", icon: <Clock className="size-3" />, label: "Scheduled" },
  completed: { variant: "success", icon: <CheckCircle2 className="size-3" />, label: "Completed" },
  cancelled: { variant: "destructive", icon: <XCircle className="size-3" />, label: "Cancelled" },
  no_show: { variant: "warning", icon: <AlertCircle className="size-3" />, label: "No Show" },
};

export function ClinicianAppointmentList({
  appointments,
}: {
  appointments: ClinicianAppointment[];
}) {
  const router = useRouter();
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id);
    try {
      const response = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || "Failed to update appointment status.");
      }

      toast.success(`Appointment marked as ${status}.`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Update failed";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  }

  if (appointments.length === 0) {
    return (
      <EmptyState
        icon={<CalendarX2 className="size-8 text-slate-500" />}
        title="No Scheduled Sessions"
        description="Patient consultation sessions booked with your clinic will appear here."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Patient</TableHead>
          <TableHead>Scheduled Slot</TableHead>
          <TableHead>Current Status</TableHead>
          <TableHead className="text-right">Update Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {appointments.map((appointment) => {
          const config = STATUS_VARIANT[appointment.status] ?? {
            variant: "secondary",
            icon: <Clock className="size-3" />,
            label: appointment.status,
          };

          return (
            <TableRow key={appointment.id}>
              <TableCell className="font-semibold text-white">
                {appointment.patientName}
              </TableCell>
              <TableCell>
                <div className="text-sm text-slate-200">
                  {new Date(appointment.scheduled_at).toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
                <div className="text-xs text-slate-400">
                  {new Date(appointment.scheduled_at).toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
                  {config.icon}
                  <span>{config.label}</span>
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex items-center justify-end w-44">
                  {updatingId === appointment.id ? (
                    <div className="flex items-center gap-2 text-xs text-indigo-400 py-2">
                      <Loader2 className="size-3.5 animate-spin" /> Saving...
                    </div>
                  ) : (
                    <Select
                      value={appointment.status}
                      disabled={updatingId === appointment.id}
                      onChange={(event) =>
                        void updateStatus(appointment.id, event.target.value)
                      }
                      className="text-xs h-8"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="no_show">No Show</option>
                    </Select>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
