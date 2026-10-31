import { PhoneCall } from "lucide-react";

// Always visible on the patient chat surface. Safety requirement: crisis
// resources must be reachable regardless of AI state.
export function CrisisBanner() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-foreground shadow-sm shadow-destructive/10 backdrop-blur-sm">
      <span className="flex items-center gap-1.5 font-bold text-destructive">
        <PhoneCall className="size-3.5" />
        In crisis? Immediate help:
      </span>
      <span className="text-foreground/90">Emergency: 112 (India) / 911 (US)</span>
      <span className="text-foreground/90">iCall: 9152987821</span>
      <span className="text-foreground/90">AASRA 24x7: +91-9820466726</span>
    </div>
  );
}
