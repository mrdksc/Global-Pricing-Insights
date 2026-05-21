import { Trophy } from "lucide-react";
import type { StrategicOption } from "@/lib/scoring";

export function TopOptions({ options, region }: { options: StrategicOption[]; region: "USA" | "EU" }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Trophy className="h-5 w-5 text-primary" />
        <h3 className="text-base font-semibold text-foreground">Top 3 Strategic Options</h3>
        <span className="ml-auto text-[10px] text-muted-foreground">
          Ranked by pillar-weighted composite score
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {options.map((o, i) => (
          <div
            key={o.key}
            className={`relative rounded-lg border p-4 ${
              i === 0
                ? "border-primary bg-[var(--primary-soft)]"
                : "border-border bg-background"
            }`}
          >
            <div className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
              {i + 1}
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Option {i + 1}
            </p>
            <h4 className="mt-1 text-sm font-semibold text-foreground">{o.name}</h4>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <Stat label="Score" value={`${o.composite}/100`} />
              <Stat label="Peak Rev" value={`$${o.peakRevM}M`} />
              {region === "EU" && <Stat label="ICER" value={`€${(o.icer / 1000).toFixed(0)}k`} />}
              <Stat label="Payer Prob" value={`${Math.round(o.payerProb * 100)}%`} />
            </div>
            <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{o.why}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-card px-2 py-1.5 border border-border">
      <p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-xs font-semibold text-[var(--primary-deep)]">{value}</p>
    </div>
  );
}
