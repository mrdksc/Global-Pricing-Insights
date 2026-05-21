import { useMemo, useState } from "react";
import { Sliders, RotateCcw, TrendingUp, Gauge } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "./ChartCard";

const BLUE = ["#1e63d6", "#3b82f6", "#1e3a8a", "#60a5fa", "#0c4a8a"];

type Region = "USA" | "EU";

// Factor weights from RinaS_Petosemtamab_Pricing_Strategy_Factors_and_Algorithm.xlsx
const USA_FACTORS = [
  { key: "clinical", label: "Clinical differentiation (ORR/PFS/OS)", weight: 0.22, default: 75 },
  { key: "unmet", label: "Unmet need (refractory line)", weight: 0.18, default: 80 },
  { key: "competitor", label: "Competitor pricing benchmark", weight: 0.15, default: 65 },
  { key: "corridor", label: "WAC/net corridor fit", weight: 0.12, default: 70 },
  { key: "formulary", label: "Formulary placement probability", weight: 0.10, default: 60 },
  { key: "pa", label: "PA / step-therapy risk (inverse)", weight: 0.08, default: 55 },
  { key: "rebate", label: "Rebate impact tolerance", weight: 0.07, default: 50 },
  { key: "peak", label: "Peak sales forecast strength", weight: 0.05, default: 65 },
  { key: "rwe", label: "RWE plan strength", weight: 0.03, default: 60 },
];

const EU_FACTORS = [
  { key: "icer", label: "ICER threshold fit (NICE/G-BA/HAS/AIFA)", weight: 0.25, default: 65 },
  { key: "superiority", label: "Clinical superiority vs local SOC", weight: 0.20, default: 70 },
  { key: "qaly", label: "Cost/QALY acceptability", weight: 0.15, default: 60 },
  { key: "hta", label: "HTA evidence package (GVD/LVD)", weight: 0.12, default: 65 },
  { key: "reimb", label: "Reimbursement decision confidence", weight: 0.10, default: 60 },
  { key: "sequence", label: "Launch sequence / reference pricing", weight: 0.08, default: 70 },
  { key: "comparator", label: "Local comparator pricing fit", weight: 0.07, default: 65 },
  { key: "access", label: "Managed entry / access flexibility", weight: 0.03, default: 60 },
];

interface Props {
  region: Region;
  country: string;
}

export function ScenarioSimulator({ region, country }: Props) {
  const isUSA = region === "USA";
  const factors = isUSA ? USA_FACTORS : EU_FACTORS;

  const [scores, setScores] = useState<Record<string, number>>(
    () => Object.fromEntries(factors.map((f) => [f.key, f.default]))
  );

  // Commercial levers
  const [listPrice, setListPrice] = useState(isUSA ? 13000 : 6500); // per month
  const [rebate, setRebate] = useState(isUSA ? 55 : 25); // %
  const [coverage, setCoverage] = useState(isUSA ? 70 : 65); // %
  const [uptake, setUptake] = useState(60); // %
  const [persistence, setPersistence] = useState(75); // %
  const [eligiblePts, setEligiblePts] = useState(isUSA ? 18000 : 22000);
  const [wtp, setWtp] = useState(50000); // €/QALY
  const [qalyGain, setQalyGain] = useState(1.2);

  // Sync defaults when region changes
  const resetAll = () => {
    setScores(Object.fromEntries(factors.map((f) => [f.key, f.default])));
    setListPrice(isUSA ? 13000 : 6500);
    setRebate(isUSA ? 55 : 25);
    setCoverage(isUSA ? 70 : 65);
    setUptake(60);
    setPersistence(75);
  };

  // Weighted value score 0-100
  const valueScore = useMemo(
    () => factors.reduce((s, f) => s + (scores[f.key] ?? 0) * f.weight, 0),
    [scores, factors]
  );

  const cur = isUSA ? "$" : "€";
  const fmt = (n: number) =>
    n >= 1_000_000 ? `${cur}${(n / 1_000_000).toFixed(1)}M` :
    n >= 1000 ? `${cur}${(n / 1000).toFixed(1)}k` : `${cur}${Math.round(n)}`;

  // Recommended price: anchor on list, adjust by value score (50 = neutral)
  // Multiplier ranges roughly 0.75x – 1.25x
  const valueMultiplier = 0.75 + (valueScore / 100) * 0.5;
  const recommendedList = listPrice * valueMultiplier;
  const netPrice = recommendedList * (1 - rebate / 100);

  // EU: ICER-derived ceiling per month (rough: WTP * QALY / 12 months)
  const icerCeilingMonthly = (wtp * qalyGain) / 12;

  // Annual revenue model
  const annualRevenue =
    eligiblePts *
    (coverage / 100) *
    (uptake / 100) *
    (persistence / 100) *
    netPrice *
    12;

  // Corridor
  const floor = listPrice * 0.6;
  const ceiling = listPrice * 1.15;
  const corridorData = [
    { name: "Floor", v: Math.round(floor) },
    { name: "Recommended List", v: Math.round(recommendedList) },
    { name: "Net (post-rebate)", v: Math.round(netPrice) },
    { name: "Ceiling", v: Math.round(ceiling) },
  ];

  // Sensitivity: ±10pt swing on each factor → ΔvalueScore × pricing multiplier × revenue base
  const sensitivity = useMemo(() => {
    const base = annualRevenue;
    return factors
      .map((f) => {
        const deltaScore = 10 * f.weight; // shift in weighted score from +10 pts
        const deltaMult = (deltaScore / 100) * 0.5; // change in valueMultiplier
        const impact = (deltaMult / valueMultiplier) * base;
        return { factor: f.label.split(" (")[0], impact: Math.round(impact) };
      })
      .sort((a, b) => b.impact - a.impact);
  }, [factors, annualRevenue, valueMultiplier]);

  // Price-revenue curve (sweep list price ±40%)
  const sweep = useMemo(() => {
    const pts = [];
    for (let pct = 60; pct <= 140; pct += 10) {
      const lp = listPrice * (pct / 100);
      const np = lp * valueMultiplier * (1 - rebate / 100);
      const rev =
        eligiblePts * (coverage / 100) * (uptake / 100) * (persistence / 100) * np * 12;
      pts.push({ price: Math.round(lp), revenue: Math.round(rev / 1_000_000) });
    }
    return pts;
  }, [listPrice, valueMultiplier, rebate, coverage, uptake, persistence, eligiblePts]);

  const scoreColor =
    valueScore >= 70 ? "text-emerald-600" : valueScore >= 55 ? "text-primary" : "text-amber-600";

  return (
    <section
      data-export-section
      className="rounded-xl border border-border bg-card p-6 shadow-sm"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-primary" />
          <div>
            <h3 className="text-base font-semibold">
              Scenario Simulator — Optimal Launch Price
            </h3>
            <p className="text-xs text-muted-foreground">
              {isUSA ? "USA · WAC + rebate model" : `${country} · ICER-driven model`} ·
              Adjust factors, willingness-to-pay & access levers to test price scenarios
            </p>
          </div>
        </div>
        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT: Factor sliders */}
        <div className="space-y-3 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Strategic Factors (score 0–100)
          </p>
          <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {factors.map((f) => (
              <div key={f.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{f.label}</span>
                  <span className="text-muted-foreground">
                    w {(f.weight * 100).toFixed(0)}% ·{" "}
                    <span className="font-semibold text-primary">{scores[f.key]}</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={scores[f.key] ?? 0}
                  onChange={(e) =>
                    setScores((s) => ({ ...s, [f.key]: Number(e.target.value) }))
                  }
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--primary-soft)] accent-primary"
                />
              </div>
            ))}
          </div>
        </div>

        {/* MIDDLE: Commercial levers */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Commercial & Access Levers
          </p>
          <Lever label={`Anchor List Price (${cur}/mo)`} value={listPrice} onChange={setListPrice} min={isUSA ? 5000 : 2000} max={isUSA ? 25000 : 15000} step={500} fmtFn={(v) => fmt(v)} />
          <Lever label="Rebate / HTA Discount (%)" value={rebate} onChange={setRebate} min={0} max={80} step={1} fmtFn={(v) => `${v}%`} />
          <Lever label="Coverage / Reimbursement (%)" value={coverage} onChange={setCoverage} min={20} max={100} step={1} fmtFn={(v) => `${v}%`} />
          <Lever label="Uptake / Line Share (%)" value={uptake} onChange={setUptake} min={5} max={100} step={1} fmtFn={(v) => `${v}%`} />
          <Lever label="Persistence (%)" value={persistence} onChange={setPersistence} min={20} max={100} step={1} fmtFn={(v) => `${v}%`} />
          <Lever label="Eligible Patients" value={eligiblePts} onChange={setEligiblePts} min={1000} max={100000} step={1000} fmtFn={(v) => v.toLocaleString()} />
          {!isUSA && (
            <>
              <Lever label="Willingness-to-Pay (€/QALY)" value={wtp} onChange={setWtp} min={20000} max={150000} step={5000} fmtFn={(v) => `€${(v / 1000).toFixed(0)}k`} />
              <Lever label="QALY Gain vs SOC" value={qalyGain} onChange={setQalyGain} min={0.2} max={3} step={0.1} fmtFn={(v) => `${v.toFixed(1)} QALYs`} />
            </>
          )}
        </div>

        {/* RIGHT: Outputs */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Simulated Outcome
          </p>

          <div className="rounded-lg border border-primary/30 bg-gradient-to-br from-[var(--primary-soft)] to-card p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Gauge className="h-3.5 w-3.5" /> Weighted Value Score
            </div>
            <div className={`mt-1 text-3xl font-bold ${scoreColor}`}>
              {valueScore.toFixed(1)}
              <span className="text-base text-muted-foreground">/100</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${valueScore}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Value multiplier {valueMultiplier.toFixed(2)}× anchor
            </p>
          </div>

          <OutBox label="Recommended List Price" value={fmt(recommendedList)} hint="per month" />
          <OutBox label="Net Price (post-rebate)" value={fmt(netPrice)} hint={`${rebate}% off list`} accent />
          {!isUSA && (
            <OutBox
              label="ICER-Derived Ceiling"
              value={fmt(icerCeilingMonthly)}
              hint={`WTP €${(wtp / 1000).toFixed(0)}k × ${qalyGain.toFixed(1)} QALY`}
            />
          )}
          <OutBox
            label="Projected Peak Annual Revenue"
            value={fmt(annualRevenue)}
            hint={`${eligiblePts.toLocaleString()} pts · capture ${((coverage * uptake * persistence) / 10000).toFixed(0)}%`}
          />

          {!isUSA && netPrice * 12 > wtp * qalyGain && (
            <div className="rounded-md border border-amber-400 bg-amber-50 p-2 text-[11px] text-amber-900">
              ⚠ Net annual price exceeds WTP threshold — HTA rejection risk.
            </div>
          )}
        </div>
      </div>

      {/* Visualizations */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Price Corridor — Scenario"
          subtitle="Floor · Recommended · Net · Ceiling (per month)"
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={corridorData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => fmt(v)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Bar dataKey="v" radius={[6, 6, 0, 0]}>
                {corridorData.map((_, i) => (
                  <Cell key={i} fill={BLUE[i % BLUE.length]} />
                ))}
              </Bar>
              {!isUSA && (
                <ReferenceLine
                  y={icerCeilingMonthly}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{ value: "ICER ceiling", fontSize: 10, fill: "#dc2626" }}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Price → Revenue Sensitivity"
          subtitle="Annual revenue ($M) across list price sweep"
        >
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={sweep}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="price"
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => fmt(v)}
              />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${cur}${v}M`} />
              <Tooltip
                formatter={(v: number, n: string) =>
                  n === "revenue" ? `${cur}${v}M` : fmt(v as number)
                }
                labelFormatter={(v) => `List ${fmt(v as number)}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Annual Revenue"
                stroke={BLUE[0]}
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <ReferenceLine
                x={Math.round(listPrice)}
                stroke={BLUE[2]}
                strokeDasharray="4 4"
                label={{ value: "Anchor", fontSize: 10, fill: BLUE[2] }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6">
        <ChartCard
          title="Sensitivity Analysis — Revenue Impact of +10pt Factor Shift"
          subtitle="Identifies top evidence-investment priorities"
        >
          <ResponsiveContainer width="100%" height={Math.max(220, factors.length * 28)}>
            <BarChart data={sensitivity} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tickFormatter={(v) => fmt(v)} tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="factor"
                tick={{ fontSize: 11 }}
                width={220}
              />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Bar dataKey="impact" fill={BLUE[1]} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-5 flex items-start gap-2 rounded-lg border border-primary/20 bg-[var(--primary-soft)]/40 p-4 text-xs text-foreground">
        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <span className="font-semibold">Algorithm:</span> Net Price = Anchor List ×
          Value Multiplier (0.75–1.25×, driven by weighted factor score) × (1 − Rebate).
          Revenue = Eligible Patients × Coverage × Uptake × Persistence × Net Price × 12.
          {!isUSA && " ICER ceiling = WTP × QALY gain ÷ 12 enforces HTA acceptability."}
        </p>
      </div>
    </section>
  );
}

function Lever({
  label,
  value,
  onChange,
  min,
  max,
  step,
  fmtFn,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
  fmtFn: (v: number) => string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-semibold text-primary">{fmtFn(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--primary-soft)] accent-primary"
      />
    </div>
  );
}

function OutBox({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        accent ? "border-primary bg-primary/5" : "border-border bg-background"
      }`}
    >
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-foreground">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
