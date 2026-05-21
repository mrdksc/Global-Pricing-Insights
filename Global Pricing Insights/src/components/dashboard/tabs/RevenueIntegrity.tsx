import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { filterEU, filterUSA, type ProductKey } from "@/data/pricing";

const BLUE = ["#1e63d6", "#3b82f6", "#1e3a8a", "#60a5fa", "#0c4a8a"];

export function RevenueIntegrity({
  product,
  region,
  country,
  indication,
}: {
  product: ProductKey;
  region: "USA" | "EU";
  country: string;
  indication: string;
}) {
  const isUSA = region === "USA";
  const rows = isUSA ? filterUSA(product, indication) : filterEU(product, country, indication);

  const list = rows.reduce((a, r: any) => a + (isUSA ? r.List_Price_USD : r.List_Price_EUR), 0) / Math.max(1, rows.length);
  const net = rows.reduce((a, r: any) => a + (isUSA ? r.Net_Price_USD : r.Net_Price_EUR), 0) / Math.max(1, rows.length);
  const rebatePct = rows.reduce((a, r: any) => a + (isUSA ? r.Rebate_Pct : r.Discount_Pct), 0) / Math.max(1, rows.length);

  // GTN waterfall
  const statutory = list * (isUSA ? 0.085 : 0.04);
  const commercial = (list - statutory) * (rebatePct / 100) * 0.7;
  const tta = (list - statutory) * (rebatePct / 100) * 0.2;
  const returns = list * 0.015;
  const computedNet = list - statutory - commercial - tta - returns;
  const gtnSteps = [
    { name: "WAC/List", value: Math.round(list), fill: BLUE[2] },
    { name: "Statutory", value: -Math.round(statutory), fill: "#ef4444" },
    { name: "Commercial", value: -Math.round(commercial), fill: "#f59e0b" },
    { name: isUSA ? "340B" : "Mandatory", value: -Math.round(tta), fill: "#f59e0b" },
    { name: "Returns", value: -Math.round(returns), fill: "#ef4444" },
    { name: "Net", value: Math.round(computedNet), fill: BLUE[0] },
  ];

  const rebateChannels = isUSA
    ? [
        { ch: "PBM", val: Math.round(rebatePct * 0.55) },
        { ch: "Medicaid", val: Math.round(rebatePct * 0.2) },
        { ch: "340B", val: Math.round(rebatePct * 0.15) },
        { ch: "Part D Cat", val: Math.round(rebatePct * 0.1) },
      ]
    : [
        { ch: "Statutory", val: Math.round(rebatePct * 0.45) },
        { ch: "Confidential", val: Math.round(rebatePct * 0.4) },
        { ch: "Pay-for-perf", val: Math.round(rebatePct * 0.15) },
      ];

  const realization = ["Q1", "Q2", "Q3", "Q4"].map((q, i) => ({
    q,
    Plan: Math.round(net),
    Actual: Math.round(net * (0.94 + i * 0.015)),
  }));

  const trueUp = ["Q1", "Q2", "Q3", "Q4"].map((q, i) => ({
    q,
    Accrual: Math.round(list * 0.18),
    Settlement: Math.round(list * (0.19 + (i % 2 === 0 ? 0.02 : -0.01))),
  }));

  const leakage = [
    { driver: "Rebate over-accrual", impact: 32 },
    { driver: "Returns leakage", impact: 18 },
    { driver: "Channel inventory", impact: 14 },
    { driver: "Co-pay mix", impact: 11 },
    { driver: "Chargeback errors", impact: 9 },
  ];

  return (
    <div className="space-y-6">
      <ChartCard title="Gross-to-Net Waterfall" subtitle={`${isUSA ? "USD" : "EUR"} per unit · ${product} ${indication === "All" ? "" : `· ${indication}`}`}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={gtnSteps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="value">
              {gtnSteps.map((s, i) => <Cell key={i} fill={s.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <p className="mt-1 text-[11px] text-muted-foreground"><b>Logic:</b> Each red/orange bar is a discount stack; the final blue bar is the realized net. Net realization = {((computedNet / list) * 100).toFixed(0)}% of list.</p>
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Rebate Exposure by Channel" subtitle="Share of total rebate %">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={rebateChannels} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="ch" type="category" tick={{ fontSize: 11 }} width={100} />
              <Tooltip />
              <Bar dataKey="val" fill={BLUE[1]} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Net Price Realization" subtitle="Plan vs Actual by quarter">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={realization}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="q" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Plan" stroke={BLUE[2]} strokeWidth={2} />
              <Line type="monotone" dataKey="Actual" stroke={BLUE[0]} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="True-up Variance" subtitle="Accrual vs settlement">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={trueUp}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="q" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Accrual" fill={BLUE[3]} />
              <Bar dataKey="Settlement" fill={BLUE[1]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-[11px] text-muted-foreground"><b>Justification:</b> Persistent over-accrual in Q1/Q3 signals tighter contract analytics needed.</p>
        </ChartCard>

        <ChartCard title="Margin Leakage Pareto" subtitle="Ranked by $ impact">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={leakage} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="driver" type="category" tick={{ fontSize: 11 }} width={140} />
              <Tooltip />
              <Bar dataKey="impact" fill={BLUE[0]} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
