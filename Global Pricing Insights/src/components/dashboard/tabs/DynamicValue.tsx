import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, Circle } from "lucide-react";
import { ChartCard } from "../ChartCard";
import type { ProductKey } from "@/data/pricing";
import type { PillarScores } from "@/lib/scoring";

const BLUE = ["#1e63d6", "#3b82f6", "#1e3a8a", "#60a5fa", "#0c4a8a"];

export function DynamicValue({
  product,
  region,
  scores,
}: {
  product: ProductKey;
  region: "USA" | "EU";
  scores: PillarScores;
}) {
  const isRina = product === "Rina-S";
  const baseICER = isRina ? 52000 : 58000;

  const icerEvo = [
    { milestone: "Ph3 Primary", ICER: baseICER + 14000 },
    { milestone: "Launch", ICER: baseICER + 6000 },
    { milestone: "+RWE Y1", ICER: baseICER },
    { milestone: "+RWE Y2", ICER: baseICER - 6000 },
    { milestone: "Label Expand", ICER: baseICER - 12000 },
  ];

  const qalyData = [
    { c: product, QALY: isRina ? 1.42 : 1.18 },
    { c: "SOC", QALY: 0.78 },
    { c: "Competitor 1", QALY: 1.05 },
  ];

  const rweImpact = [
    { metric: "ICER (€/QALY)", pre: baseICER + 6000, post: baseICER - 4000 },
    { metric: "HTA upgrade %", pre: 45, post: 72 },
    { metric: "Net price uplift", pre: 0, post: 8 },
  ];

  const payers = region === "USA"
    ? [{ name: "CMS", prob: 0.62 }, { name: "Top-3 PBM", prob: 0.71 }, { name: "Commercial", prob: 0.78 }]
    : [{ name: "NICE", prob: 0.65 }, { name: "G-BA", prob: 0.72 }, { name: "HAS", prob: 0.58 }, { name: "AIFA", prob: 0.61 }];

  const htaChecklist = [
    { item: "PICO defined", done: true },
    { item: "Comparator agreed", done: true },
    { item: "Budget-impact model", done: isRina },
    { item: "RWE plan (Y1-Y2)", done: true },
    { item: "Patient-org engagement", done: isRina },
    { item: "Indirect treatment comparison", done: false },
  ];
  const readiness = Math.round((htaChecklist.filter((x) => x.done).length / htaChecklist.length) * 100);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="ICER Evolution" subtitle="€/QALY across evidence milestones · lower is better">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={icerEvo}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="milestone" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <ReferenceLine y={50000} stroke={BLUE[2]} strokeDasharray="4 4" label={{ value: "NICE WTP €50k", fontSize: 10, fill: BLUE[2] }} />
              <Tooltip formatter={(v: number) => `€${v.toLocaleString()}`} />
              <Line type="monotone" dataKey="ICER" stroke={BLUE[0]} strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-1 text-[11px] text-muted-foreground"><b>Logic:</b> Each RWE wave compresses ICER ~€6k; label expansion adds population denominator → drives below WTP threshold.</p>
        </ChartCard>

        <ChartCard title="QALY Gain vs Comparators" subtitle="Incremental quality-adjusted life years">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={qalyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="c" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="QALY" fill={BLUE[1]} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-[11px] text-muted-foreground"><b>Justification:</b> {product} delivers materially higher QALY gain vs SOC; underpins Evidence pillar = {scores.evidence}.</p>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="RWE Impact" subtitle="Pre vs post real-world evidence publication">
          <div className="space-y-2">
            {rweImpact.map((r) => (
              <div key={r.metric} className="flex items-center gap-3 text-xs">
                <span className="w-40 text-muted-foreground">{r.metric}</span>
                <div className="flex-1 rounded bg-[var(--primary-soft)] px-2 py-1 text-[var(--primary-deep)]">Pre: {r.pre.toLocaleString()}</div>
                <span>→</span>
                <div className="flex-1 rounded bg-primary px-2 py-1 text-primary-foreground">Post: {r.post.toLocaleString()}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground"><b>Logic:</b> RWE shifts ICER and HTA-upgrade probability materially; protects net-price defense at re-negotiation.</p>
        </ChartCard>

        <ChartCard title="Payer Acceptance Probability" subtitle="Bayesian blend of value + comparator gap + budget impact">
          <div className="space-y-3">
            {payers.map((p) => (
              <div key={p.name}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{p.name}</span>
                  <span className="font-semibold text-[var(--primary-deep)]">{Math.round(p.prob * 100)}%</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[var(--primary-soft)]">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${p.prob * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">HTA Readiness Scorecard</h3>
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">{readiness}% ready</span>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {htaChecklist.map((c) => (
            <div key={c.item} className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm">
              {c.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
              <span className={c.done ? "text-foreground" : "text-muted-foreground"}>{c.item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
