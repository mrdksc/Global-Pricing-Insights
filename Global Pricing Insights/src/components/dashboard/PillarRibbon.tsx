import { PILLARS, type PillarScores } from "@/lib/scoring";

export function PillarRibbon({ scores }: { scores: PillarScores }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 pr-4 border-r border-border">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[var(--primary-deep)] to-primary text-primary-foreground">
            <span className="text-lg font-bold">{scores.composite}</span>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Launch Readiness Index
            </p>
            <p className="text-sm font-medium text-foreground">Weighted composite · 0–100</p>
          </div>
        </div>
        {PILLARS.map((p) => {
          const v = (scores as any)[p.key] as number;
          return (
            <div key={p.key} className="flex-1 min-w-[140px]">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {p.label}
                </span>
                <span className="text-xs text-muted-foreground">{Math.round(p.weight * 100)}%</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-[var(--primary-deep)]">{v}</span>
                <span className="text-[10px] text-muted-foreground">/100</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-[var(--primary-soft)]">
                <div
                  className="h-1.5 rounded-full bg-primary transition-all"
                  style={{ width: `${v}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground truncate">{p.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
