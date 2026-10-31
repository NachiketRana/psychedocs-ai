import { Badge } from "@/components/ui/badge";

const URGENCY_CONFIG: Record<
  string,
  { label: string; variant: "secondary" | "warning" | "destructive" }
> = {
  low: { label: "Low urgency", variant: "secondary" },
  moderate: { label: "Moderate urgency", variant: "warning" },
  elevated: { label: "Elevated urgency", variant: "warning" },
  urgent: { label: "Urgent", variant: "destructive" },
};

export function RiskBadge({ urgency }: { urgency: string | null | undefined }) {
  if (!urgency) return null;
  const config = URGENCY_CONFIG[urgency];
  if (!config) return null;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
