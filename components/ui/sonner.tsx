"use client";

import { Toaster as SonnerToaster } from "sonner";

function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      toastOptions={{
        classNames: {
          toast:
            "glass-panel-strong rounded-2xl border-border/60 font-medium shadow-xl",
        },
        style: {
          background: "var(--popover)",
          color: "var(--popover-foreground)",
          border: "1px solid var(--glass-border)",
        },
      }}
    />
  );
}

export { Toaster };
