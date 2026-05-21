import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  hint,
  Icon,
  accent = "primary",
}: {
  label: string;
  value: string;
  hint?: string;
  Icon: LucideIcon;
  accent?: "primary" | "deep" | "soft";
}) {
  const bg =
    accent === "deep"
      ? "bg-[var(--primary-deep)] text-primary-foreground"
      : accent === "soft"
      ? "bg-[var(--primary-soft)] text-[var(--primary-deep)]"
      : "bg-primary text-primary-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold text-foreground">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-lg ${bg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
