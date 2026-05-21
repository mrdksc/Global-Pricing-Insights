import { useMemo } from "react";
import { Activity, DollarSign, ShieldCheck, Globe2 } from "lucide-react";
import { StatCard } from "./StatCard";
import { IntelTicker } from "./IntelTicker";
import { TopOptions } from "./TopOptions";
import { INDICATIONS, filterEU, filterUSA, type ProductKey } from "@/data/pricing";
import { computeScores, rankOptions, type PillarScores } from "@/lib/scoring";

export function ExecutiveSummary({
  product,
  region,
  country,
  indication,
  scores,
}: {
  product: ProductKey;
  region: "USA" | "EU";
  country: string;
  indication: string;
  scores: PillarScores;
}) {
  const isUSA = region === "USA";
  const rows = isUSA ? filterUSA(product, indication) : filterEU(product, country, indication);

  const list = rows.reduce((a, r: any) => a + (isUSA ? r.List_Price_USD : r.List_Price_EUR), 0) / Math.max(1, rows.length);
  const net = rows.reduce((a, r: any) => a + (isUSA ? r.Net_Price_USD : r.Net_Price_EUR), 0) / Math.max(1, rows.length);
  const rebate = rows.reduce((a, r: any) => a + (isUSA ? r.Rebate_Pct : r.Discount_Pct), 0) / Math.max(1, rows.length);
  const fmt = (n: number) => (isUSA ? `$${(n / 1000).toFixed(1)}k` : `€${(n / 1000).toFixed(1)}k`);

  const options = useMemo(() => rankOptions({ product, region, country, indication }, scores), [product, region, country, indication, scores]);

  // Per-indication readiness cards
  const indicationScores = INDICATIONS[product].map((ind) => ({
    ind,
    s: computeScores({ product, region, country, indication: ind.key }),
  }));

  return (
    <div className="space-y-6">
      <IntelTicker product={product} region={region} compact />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Launch Readiness" value={`${scores.composite}/100`} hint="Weighted composite" Icon={Activity} />
        <StatCard label="Avg List Price" value={fmt(list)} hint={`${rows.length} records`} Icon={DollarSign} accent="deep" />
        <StatCard label="Avg Net Price" value={fmt(net)} hint={`${rebate.toFixed(0)}% off list`} Icon={ShieldCheck} accent="soft" />
        <StatCard label="Market" value={isUSA ? "USA" : country} hint={isUSA ? "Free pricing" : "HTA-driven"} Icon={Globe2} />
      </section>

      <TopOptions options={options} region={region} />

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Indication Readiness · {product}
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {indicationScores.map(({ ind, s }) => (
            <div key={ind.key} className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{ind.short}</p>
                  <p className="text-sm font-medium text-foreground">{ind.label}</p>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  {s.composite}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-[10px]">
                <Mini label="Mkt" v={s.market} />
                <Mini label="Acc" v={s.access} />
                <Mini label="Evd" v={s.evidence} />
                <Mini label="Prc" v={s.pricing} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Mini({ label, v }: { label: string; v: number }) {
  return (
    <div className="rounded bg-[var(--primary-soft)] p-2 text-center">
      <p className="text-[9px] uppercase text-muted-foreground">{label}</p>
      <p className="text-xs font-bold text-[var(--primary-deep)]">{v}</p>
    </div>
  );
}
