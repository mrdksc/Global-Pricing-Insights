import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { filterEU, filterUSA, EU_COUNTRIES, type ProductKey } from "@/data/pricing";

const BLUE = ["#1e63d6", "#3b82f6", "#1e3a8a", "#60a5fa", "#0c4a8a"];

// Stylized inline SVG map of USA + EU5 with launch-status fills
const USA_LAUNCH = { status: "Launched", color: "#1e3a8a" };
const EU_LAUNCH: Record<string, { status: string; color: string }> = {
  Germany: { status: "Launched", color: "#1e3a8a" },
  France: { status: "Filed", color: "#3b82f6" },
  UK: { status: "Launched", color: "#1e3a8a" },
  Italy: { status: "Planned", color: "#60a5fa" },
  Spain: { status: "At-risk", color: "#f59e0b" },
};

export function ControlTower({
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

  // IRP exposure matrix (referencing country × referenced country)
  const irpCountries = ["DE", "FR", "UK", "IT", "ES"];
  const irpMatrix = irpCountries.map((from) =>
    irpCountries.map((to) => (from === to ? 0 : Math.round(20 + Math.random() * 40))),
  );

  // MFN heatmap (channel × therapy class) - USA only
  const mfnChannels = ["Medicare Part B", "Medicare Part D", "340B", "Commercial"];
  const mfnClasses = ["ADC", "Bispecific", "mAb"];
  const mfnScore = (c: string, k: string) => {
    const base = c === "Medicare Part B" ? 70 : c === "340B" ? 55 : c === "Medicare Part D" ? 50 : 25;
    const adj = k === "ADC" ? 5 : k === "Bispecific" ? 10 : 0;
    return base + adj;
  };

  // Corridor
  const list = isUSA
    ? rows.reduce((a, r: any) => a + r.List_Price_USD, 0) / Math.max(1, rows.length)
    : rows.reduce((a, r: any) => a + r.List_Price_EUR, 0) / Math.max(1, rows.length);
  const net = isUSA
    ? rows.reduce((a, r: any) => a + r.Net_Price_USD, 0) / Math.max(1, rows.length)
    : rows.reduce((a, r: any) => a + r.Net_Price_EUR, 0) / Math.max(1, rows.length);
  const corridorData = [
    { name: product, Floor: Math.round(net * 0.85), Target: Math.round(net), Ceiling: Math.round(list) },
  ];

  // Launch sequencing
  const sequence = isUSA
    ? [{ m: "M0", c: "USA" }, { m: "M+3", c: "DE" }, { m: "M+6", c: "UK" }, { m: "M+9", c: "FR" }, { m: "M+12", c: "IT" }, { m: "M+15", c: "ES" }]
    : [{ m: "M0", c: "DE" }, { m: "M+4", c: "USA" }, { m: "M+6", c: "UK" }, { m: "M+9", c: "FR" }, { m: "M+12", c: "IT" }, { m: "M+15", c: "ES" }];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h3 className="text-base font-semibold text-foreground">Country Launch Map</h3>
        <p className="text-xs text-muted-foreground">
          USA + EU5 launch status · scoped to {product} · {indication === "All" ? "all indications" : indication}
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-6">
          <MapTile flag="🇺🇸" name="USA" status={USA_LAUNCH.status} color={USA_LAUNCH.color} />
          {EU_COUNTRIES.map((c) => (
            <MapTile key={c} flag={flag(c)} name={c} status={EU_LAUNCH[c].status} color={EU_LAUNCH[c].color} />
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          <b>Logic:</b> status reflects filing + reimbursement decision. Spain flagged at-risk due to delayed AEMPS process; Italy planned post-AIFA negotiation window.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="IRP Exposure Matrix" subtitle="External reference pricing · % expected erosion if referenced">
          <div className="overflow-auto">
            <table className="w-full text-xs">
              <thead>
                <tr><th className="p-1 text-left text-muted-foreground">From ↓ / Ref →</th>
                  {irpCountries.map((c) => <th key={c} className="p-1 text-muted-foreground">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {irpMatrix.map((row, i) => (
                  <tr key={i}>
                    <td className="p-1 font-medium">{irpCountries[i]}</td>
                    {row.map((v, j) => (
                      <td key={j} className="p-1 text-center font-medium" style={{ background: `rgba(30,99,214,${v / 100})`, color: v > 40 ? "#fff" : "#0c4a8a" }}>
                        {v === 0 ? "—" : `${v}%`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground"><b>Justification:</b> Germany & UK most-referenced → defend list price; sequence Spain/Italy last to limit downward drag.</p>
        </ChartCard>

        <ChartCard title={isUSA ? "MFN Risk Heatmap (USA)" : "EU5 Price Corridor"} subtitle={isUSA ? "Most-Favored-Nation exposure by channel × class" : "Floor · Target · Ceiling"}>
          {isUSA ? (
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead><tr><th className="p-1 text-left text-muted-foreground">Channel / Class</th>{mfnClasses.map((k) => <th key={k} className="p-1 text-muted-foreground">{k}</th>)}</tr></thead>
                <tbody>
                  {mfnChannels.map((c) => (
                    <tr key={c}>
                      <td className="p-1 font-medium">{c}</td>
                      {mfnClasses.map((k) => {
                        const v = mfnScore(c, k);
                        return <td key={k} className="p-1 text-center font-medium" style={{ background: `rgba(220, 38, 38, ${v / 120})`, color: v > 55 ? "#fff" : "#7f1d1d" }}>{v}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-muted-foreground"><b>Justification:</b> Part B and 340B carry the largest MFN drag for ADC/bispecific classes; favor commercial-channel net-price contracts.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={corridorData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Floor" fill={BLUE[3]} />
                <Bar dataKey="Target" fill={BLUE[1]} />
                <Bar dataKey="Ceiling" fill={BLUE[2]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Launch Sequencing" subtitle="Recommended country order minimizing IRP drag">
        <div className="flex flex-wrap items-center gap-2">
          {sequence.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="rounded-lg border border-primary/30 bg-[var(--primary-soft)] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.m}</p>
                <p className="text-sm font-semibold text-[var(--primary-deep)]">{s.c}</p>
              </div>
              {i < sequence.length - 1 && <span className="text-muted-foreground">→</span>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground"><b>Logic:</b> Anchor in highest-tolerance markets first (USA/DE), then expand to IRP-sensitive markets (FR/IT/ES) once corridor is set.</p>
      </ChartCard>
    </div>
  );
}

function MapTile({ flag, name, status, color }: { flag: string; name: string; status: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3 text-center">
      <div className="text-2xl">{flag}</div>
      <p className="mt-1 text-xs font-semibold">{name}</p>
      <p className="mt-1 inline-block rounded px-2 py-0.5 text-[10px] font-medium text-white" style={{ background: color }}>{status}</p>
    </div>
  );
}

function flag(c: string) {
  return { Germany: "🇩🇪", France: "🇫🇷", UK: "🇬🇧", Italy: "🇮🇹", Spain: "🇪🇸" }[c] || "🏳";
}
