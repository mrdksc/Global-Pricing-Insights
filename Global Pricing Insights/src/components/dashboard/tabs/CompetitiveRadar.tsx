import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "../ChartCard";
import { IntelTicker } from "../IntelTicker";
import type { ProductKey } from "@/data/pricing";

const BLUE = ["#1e63d6", "#3b82f6", "#1e3a8a", "#60a5fa", "#0c4a8a"];

export function CompetitiveRadar({
  product,
  region,
}: {
  product: ProductKey;
  region: "USA" | "EU";
}) {
  const isRina = product === "Rina-S";

  const radar = [
    { axis: "Pipeline density", v: isRina ? 65 : 55 },
    { axis: "Comparator gap", v: isRina ? 40 : 55 },
    { axis: "Biosimilar timeline", v: 20 },
    { axis: "Contracting aggression", v: region === "USA" ? 70 : 50 },
    { axis: "Label expansion risk", v: 45 },
  ];

  const pipeline = [
    { q: "Q2'26", launches: isRina ? 1 : 2 },
    { q: "Q3'26", launches: 2 },
    { q: "Q4'26", launches: 1 },
    { q: "Q1'27", launches: isRina ? 3 : 1 },
    { q: "Q2'27", launches: 2 },
  ];

  const comparators = isRina
    ? [
        { name: "Rina-S", price: 8200 },
        { name: "ADC Class A", price: 7800 },
        { name: "SOC chemo", price: 1200 },
        { name: "Pipeline Y", price: 7400 },
      ]
    : [
        { name: "Peto", price: 9100 },
        { name: "Cetuximab+Chemo", price: 4800 },
        { name: "Pembro", price: 8400 },
        { name: "Pipeline Y", price: 8800 },
      ];

  const biosimilar = ["Y0", "Y+1", "Y+3", "Y+5", "Y+7", "Y+10"].map((y, i) => ({
    y,
    Share: Math.max(0, 100 - [0, 0, 0, 5, 25, 55][i]),
  }));

  const contracting = ["2022", "2023", "2024", "2025", "2026"].map((y, i) => ({
    y,
    OBA: 12 + i * 6,
    VBC: 8 + i * 5,
    Rebate: 48 + i * 2,
  }));

  return (
    <div className="space-y-6">
      <IntelTicker product={product} region={region} compact={false} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Competitive Threat Radar" subtitle="0 = low threat, 100 = high threat">
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radar}>
              <PolarGrid stroke="#e5e7eb" />
              <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis tick={{ fontSize: 10 }} angle={90} />
              <Radar dataKey="v" stroke={BLUE[0]} fill={BLUE[1]} fillOpacity={0.5} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-[11px] text-muted-foreground"><b>Logic:</b> Contracting aggression dominant in USA → respond with OBA. Biosimilar low (ADC/bispecific complexity).</p>
        </ChartCard>

        <ChartCard title="Pipeline Launch Timeline" subtitle="Competitor launches per quarter">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={pipeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="q" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="launches" fill={BLUE[0]} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Comparator Pricing Grid" subtitle={`Net price per ${region === "USA" ? "$" : "€"} per unit`}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={comparators} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
              <Tooltip />
              <Bar dataKey="price" fill={BLUE[1]} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Biosimilar Risk · LOE Clock" subtitle="% market share retained over years from launch">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={biosimilar}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="y" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="Share" stroke={BLUE[0]} strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Contracting Trends" subtitle="OBA share, VBC share, average rebate %">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={contracting}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="y" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="OBA" stroke={BLUE[0]} strokeWidth={2} />
            <Line type="monotone" dataKey="VBC" stroke={BLUE[1]} strokeWidth={2} />
            <Line type="monotone" dataKey="Rebate" stroke={BLUE[2]} strokeWidth={2} strokeDasharray="4 4" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
