import {
  competitorsEU,
  competitorsUSA,
  filterEU,
  filterUSA,
  type ProductKey,
} from "@/data/pricing";

export type Region = "USA" | "EU";

export const PILLARS = [
  { key: "market", label: "Market", weight: 0.3, hint: "IRP · MFN · Sequence · Density" },
  { key: "access", label: "Access", weight: 0.25, hint: "Payer · HTA · Coverage" },
  { key: "evidence", label: "Evidence", weight: 0.25, hint: "ICER · QALY · RWE · Superiority" },
  { key: "pricing", label: "Pricing", weight: 0.2, hint: "Corridor · GTN · Realization" },
] as const;

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export interface ScoreInput {
  product: ProductKey;
  region: Region;
  country: string;
  indication: string; // "All" or specific key
}

export interface PillarScores {
  market: number;
  access: number;
  evidence: number;
  pricing: number;
  composite: number;
  variables: Record<string, number>;
}

export function computeScores(input: ScoreInput): PillarScores {
  const { product, region, country, indication } = input;
  const isUSA = region === "USA";
  const rows = isUSA ? filterUSA(product, indication) : filterEU(product, country, indication);
  const comps = isUSA ? competitorsUSA() : competitorsEU(country);

  const ourNet = isUSA
    ? avg(rows.map((r: any) => r.Net_Price_USD))
    : avg(rows.map((r: any) => r.Net_Price_EUR));
  const compNet = isUSA
    ? avg(comps.map((r: any) => r.Net_Price_USD))
    : avg(comps.map((r: any) => r.Net_Price_EUR));
  const rebateAvg = isUSA
    ? avg(rows.map((r: any) => r.Rebate_Pct))
    : avg(rows.map((r: any) => r.Discount_Pct));
  const icer = isUSA ? 0 : avg(rows.map((r: any) => r.ICER_QALY));

  // Product-specific baselines
  const isRina = product === "Rina-S";
  const evidenceBase = isRina ? 78 : 72; // Rina-S ADC, strong ORR; Peto bispecific, mHNSCC

  // Variables (0..100)
  const v = {
    irp_exposure: clamp(100 - (isUSA ? 35 : 65)), // EU more exposed via IRP
    mfn_risk: clamp(isUSA ? 55 : 90), // MFN is US-centric
    launch_sequence: clamp(isUSA ? 80 : country === "Germany" ? 85 : 65),
    competitor_density: clamp(100 - Math.min(80, comps.length * 1.2)),
    payer_accept: clamp(
      isUSA ? 70 - (rebateAvg - 55) * 0.6 : 60 + (50000 - icer) / 1000,
    ),
    hta_readiness: clamp(isUSA ? 78 : isRina ? 68 : 62),
    coverage: clamp(isUSA ? 72 : 70),
    formulary: clamp(isUSA ? 65 - (rebateAvg - 50) * 0.4 : 60),
    icer_fit: clamp(isUSA ? 75 : Math.max(20, 100 - (icer - 30000) / 600)),
    qaly_gain: clamp(evidenceBase + (isRina ? 4 : -2)),
    rwe: clamp(evidenceBase - 8),
    superiority: clamp(evidenceBase + (isRina ? 6 : 2)),
    corridor_fit: clamp(isUSA ? 72 : 68),
    gtn: clamp(isUSA ? 100 - rebateAvg * 0.9 : 100 - rebateAvg * 0.8),
    realization: clamp(isUSA ? 78 : 72),
    rebate_exposure: clamp(100 - rebateAvg),
    margin: clamp(isUSA ? (ourNet / Math.max(1, compNet)) * 65 : (ourNet / Math.max(1, compNet)) * 60),
  };

  const market = avg([v.irp_exposure, v.mfn_risk, v.launch_sequence, v.competitor_density]);
  const access = avg([v.payer_accept, v.hta_readiness, v.coverage, v.formulary]);
  const evidence = avg([v.icer_fit, v.qaly_gain, v.rwe, v.superiority]);
  const pricing = avg([v.corridor_fit, v.gtn, v.realization, v.rebate_exposure, v.margin]);

  const composite =
    market * PILLARS[0].weight +
    access * PILLARS[1].weight +
    evidence * PILLARS[2].weight +
    pricing * PILLARS[3].weight;

  return {
    market: Math.round(market),
    access: Math.round(access),
    evidence: Math.round(evidence),
    pricing: Math.round(pricing),
    composite: Math.round(composite),
    variables: v,
  };
}

export interface StrategicOption {
  key: string;
  name: string;
  composite: number;
  peakRevM: number;
  icer: number;
  payerProb: number;
  why: string;
}

export function rankOptions(input: ScoreInput, s: PillarScores): StrategicOption[] {
  const isUSA = input.region === "USA";
  const base = s.composite;

  const candidates: StrategicOption[] = [
    {
      key: "premium",
      name: "Premium-Anchor",
      composite: base + (s.evidence > 70 ? 6 : -4),
      peakRevM: isUSA ? 820 : 310,
      icer: isUSA ? 0 : 58000,
      payerProb: 0.62,
      why: `Strong Evidence pillar (${s.evidence}) justifies premium anchor; protects global corridor floor.`,
    },
    {
      key: "parity_oba",
      name: "Parity + Outcomes-Based Agreement",
      composite: base + 5,
      peakRevM: isUSA ? 740 : 360,
      icer: isUSA ? 0 : 46000,
      payerProb: 0.78,
      why: `Aligns with payer expectations (Access ${s.access}); OBA de-risks rebate exposure.`,
    },
    {
      key: "vbc",
      name: "Value-Based Risk-Share",
      composite: base + (s.evidence > 65 ? 4 : 1),
      peakRevM: isUSA ? 690 : 340,
      icer: isUSA ? 0 : 42000,
      payerProb: 0.82,
      why: `Pay-for-response converts RWE into price defense; lifts HTA acceptance in EU5.`,
    },
    {
      key: "penetration",
      name: "Penetration Pricing",
      composite: base - 6,
      peakRevM: isUSA ? 540 : 250,
      icer: isUSA ? 0 : 32000,
      payerProb: 0.85,
      why: `Maximizes uptake but caps Pricing pillar (${s.pricing}); erodes global reference price.`,
    },
    {
      key: "indication_seq",
      name: "Indication-Sequenced Launch",
      composite: base + 3,
      peakRevM: isUSA ? 770 : 330,
      icer: isUSA ? 0 : 48000,
      payerProb: 0.7,
      why: `Lead with highest-value indication, expand label; preserves price across follow-ons.`,
    },
    {
      key: "mfn",
      name: "MFN-Shielded Net",
      composite: base + (isUSA ? 4 : -2),
      peakRevM: isUSA ? 760 : 280,
      icer: isUSA ? 0 : 60000,
      payerProb: 0.65,
      why: `Net-price contracting insulates from MFN/IRP shocks (Market ${s.market}); list price preserved.`,
    },
  ];

  return candidates
    .map((c) => ({ ...c, composite: Math.round(Math.max(0, Math.min(100, c.composite))) }))
    .sort((a, b) => b.composite - a.composite)
    .slice(0, 3);
}
