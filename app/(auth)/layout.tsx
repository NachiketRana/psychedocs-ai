import { HeartPulse } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="gradient-primary flex size-14 animate-[float-up_4s_ease-in-out_infinite] items-center justify-center rounded-2xl text-primary-foreground shadow-xl shadow-primary/30">
          <HeartPulse className="size-7" />
        </span>
        <div className="leading-tight">
          <p className="gradient-text text-2xl font-bold tracking-tight">
            PsycheDocs AI
          </p>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Clinical intake intelligence
          </p>
        </div>
      </div>
      <div className="w-full max-w-sm">{children}</div>
      <p className="max-w-md text-center text-xs leading-relaxed text-muted-foreground">
        Decision support only — not diagnosis or treatment. Use synthetic data
        for demonstrations.
      </p>
    </main>
  );
}
