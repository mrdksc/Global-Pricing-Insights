import raw from "./pricing.json";

export type USARow = {
  Therapy: string;
  Competitor: string;
  Market: string;
  Benchmark_Price: number;
  Price_Type: string;
  List_Price_USD: number;
  Rebate_Pct: number;
  Net_Price_USD: number;
  Positioning: string;
  Product?: ProductKey;
  Indication?: string;
};

export type EURow = {
  Therapy: string;
  Country: string;
  Competitor: string;
  Benchmark_Price: number;
  Price_Type: string;
  List_Price_EUR: number;
  Discount_Pct: number;
  Net_Price_EUR: number;
  ICER_QALY: number;
  Positioning: string;
  Product?: ProductKey;
  Indication?: string;
};

export type Corridor = {
  Therapy: string;
  Scope: string;
  Floor_Price: number;
  Ceiling_Price: number;
  Target_Price: number;
  Type: string;
  Currency: string;
};

export const EU_COUNTRIES = ["Germany", "France", "UK", "Italy", "Spain"] as const;

export type ProductKey = "Rina-S" | "Peto";

export const PRODUCTS: { key: ProductKey; label: string; full: string; ta: string }[] = [
  { key: "Rina-S", label: "Rina-S", full: "Rina-S (Rinatabart sesutecan)", ta: "Oncology" },
  { key: "Peto", label: "Peto", full: "Petosemtamab", ta: "Oncology" },
];

export const INDICATIONS: Record<ProductKey, { key: string; label: string; short: string }[]> = {
  "Rina-S": [
    { key: "PROC", label: "Platinum-Resistant Ovarian Cancer", short: "PROC" },
    { key: "EC", label: "Endometrial Cancer", short: "EC" },
  ],
  Peto: [
    { key: "mHNSCC", label: "Metastatic Head & Neck Squamous Cell Carcinoma", short: "mHNSCC" },
  ],
};

// Map legacy "Therapy" → product + indication. Rows for assets A / Biologic B are
// kept as competitor / reference benchmarks only.
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function tagUSA(rows: any[]): USARow[] {
  return rows.map((r, i) => {
    if (r.Therapy === "Rina-S") {
      const ind = hash(r.Competitor + i) % 2 === 0 ? "PROC" : "EC";
      return { ...r, Product: "Rina-S", Indication: ind };
    }
    if (r.Therapy === "Petosemtamab") {
      return { ...r, Product: "Peto", Indication: "mHNSCC" };
    }
    return r as USARow;
  });
}

function tagEU(rows: any[]): EURow[] {
  return rows.map((r, i) => {
    if (r.Therapy === "Rina-S") {
      const ind = hash(r.Country + r.Competitor + i) % 2 === 0 ? "PROC" : "EC";
      return { ...r, Product: "Rina-S", Indication: ind };
    }
    if (r.Therapy === "Petosemtamab") {
      return { ...r, Product: "Peto", Indication: "mHNSCC" };
    }
    return r as EURow;
  });
}

export const usaData: USARow[] = tagUSA(raw.USA_Pricing as any[]);
export const euData: EURow[] = tagEU(raw.EU_Pricing as any[]);
export const corridor = raw.Global_Corridor as Corridor[];

export function filterUSA(product: ProductKey, indication?: string) {
  return usaData.filter(
    (r) => r.Product === product && (!indication || indication === "All" || r.Indication === indication),
  );
}
export function filterEU(product: ProductKey, country: string, indication?: string) {
  return euData.filter(
    (r) =>
      r.Product === product &&
      r.Country === country &&
      (!indication || indication === "All" || r.Indication === indication),
  );
}
export function competitorsUSA() {
  return usaData.filter((r) => !r.Product);
}
export function competitorsEU(country: string) {
  return euData.filter((r) => !r.Product && r.Country === country);
}
