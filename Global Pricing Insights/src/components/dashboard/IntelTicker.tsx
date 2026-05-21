import { Radio } from "lucide-react";
import intel from "@/data/intel.json";

const SEV: Record<string, string> = {
  high: "bg-red-100 text-red-700 border-red-200",
  med: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const TYPE_LABEL: Record<string, string> = {
  HTA: "HTA",
  RWE: "RWE",
  Biosimilar: "Biosimilar",
  Competitor: "Competitor",
  Contracting: "Contracting",
};

export function IntelTicker({
  product,
  region,
  compact = false,
}: {
  product: string;
  region: "USA" | "EU";
  compact?: boolean;
}) {
  const events = intel.events
    .filter((e) => e.product === product && (e.region === region || e.region === "Global"))
    .sort((a, b) => (a.ts < b.ts ? 1 : -1));

  return (
    <div className="rounded-xl border border-primary/30 bg-gradient-to-r from-[var(--primary-soft)] to-card p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Radio className="h-4 w-4 text-primary animate-pulse" />
        <h3 className="text-sm font-semibold text-[var(--primary-deep)]">
          Competitor Intelligence · Near-Real-Time
        </h3>
        <span className="ml-auto text-[10px] text-muted-foreground">
          {events.length} events · last sync just now
        </span>
      </div>
      <div className={compact ? "flex gap-3 overflow-x-auto pb-1" : "grid gap-2"}>
        {events.slice(0, compact ? 10 : events.length).map((e) => (
          <div
            key={e.id}
            className={`${compact ? "min-w-[300px]" : ""} rounded-lg border border-border bg-card p-3`}
          >
            <div className="flex items-center gap-2">
              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${SEV[e.severity]}`}>
                {TYPE_LABEL[e.type] || e.type}
              </span>
              <span className="text-[10px] text-muted-foreground">{e.ts}</span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-foreground">{e.title}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{e.detail}</p>
          </div>
        ))}
        {events.length === 0 && (
          <p className="text-xs text-muted-foreground">No recent intel for this product / region.</p>
        )}
      </div>
    </div>
  );
}
