import { useMemo, useState } from "react";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { PillarRibbon } from "./PillarRibbon";
import { ControlTower } from "./tabs/ControlTower";
import { DynamicValue } from "./tabs/DynamicValue";
import { RevenueIntegrity } from "./tabs/RevenueIntegrity";
import { CompetitiveRadar } from "./tabs/CompetitiveRadar";
import { ScenarioSimulator } from "./ScenarioSimulator";
import { EU_COUNTRIES, INDICATIONS, type ProductKey } from "@/data/pricing";
import { computeScores } from "@/lib/scoring";

const VIEW_TABS = [
  { key: "summary", label: "Executive Summary" },
  { key: "tower", label: "A · Control Tower" },
  { key: "value", label: "B · Dynamic Value" },
  { key: "revenue", label: "C · Revenue Integrity" },
  { key: "threat", label: "D · Competitive Threat" },
  { key: "sim", label: "Scenario Simulator" },
] as const;

export function ProductDashboard({ product }: { product: ProductKey }) {
  const [region, setRegion] = useState<"USA" | "EU">("USA");
  const [country, setCountry] = useState<(typeof EU_COUNTRIES)[number]>("Germany");
  const [indication, setIndication] = useState<string>("All");
  const [view, setView] = useState<(typeof VIEW_TABS)[number]["key"]>("summary");

  const isUSA = region === "USA";
  const inds = INDICATIONS[product];

  const scores = useMemo(
    () => computeScores({ product, region, country, indication }),
    [product, region, country, indication],
  );

  return (
    <div className="space-y-5" data-export-section>
      {/* Filter bar */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Region</p>
            <div className="mt-2 inline-flex rounded-lg border border-border bg-background p-1">
              {(["USA", "EU"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRegion(r)}
                  className={`flex items-center gap-2 rounded-md px-4 py-1.5 text-xs font-medium transition ${
                    region === r ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full border-2 ${region === r ? "border-primary-foreground bg-primary-foreground" : "border-muted-foreground"}`} />
                  {r === "USA" ? "🇺🇸 USA" : "🇪🇺 EU5"}
                </button>
              ))}
            </div>
          </div>

          {!isUSA && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">EU Country</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EU_COUNTRIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCountry(c)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      country === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/50"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Indication</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                onClick={() => setIndication("All")}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  indication === "All" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/50"
                }`}
              >
                All
              </button>
              {inds.map((i) => (
                <button
                  key={i.key}
                  onClick={() => setIndication(i.key)}
                  title={i.label}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    indication === i.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/50"
                  }`}
                >
                  {i.short}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pillar ribbon */}
      <PillarRibbon scores={scores} />

      {/* View tabs */}
      <div data-export-hide className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
        {VIEW_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setView(t.key)}
            className={`flex-1 min-w-[140px] rounded-md px-3 py-2 text-xs font-medium transition ${
              view === t.key ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground hover:bg-[var(--primary-soft)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active view */}
      <div data-export-section>
        {view === "summary" && (
          <ExecutiveSummary product={product} region={region} country={country} indication={indication} scores={scores} />
        )}
        {view === "tower" && (
          <ControlTower product={product} region={region} country={country} indication={indication} />
        )}
        {view === "value" && (
          <DynamicValue product={product} region={region} scores={scores} />
        )}
        {view === "revenue" && (
          <RevenueIntegrity product={product} region={region} country={country} indication={indication} />
        )}
        {view === "threat" && (
          <CompetitiveRadar product={product} region={region} />
        )}
        {view === "sim" && (
          <ScenarioSimulator region={region} country={country} />
        )}
      </div>
    </div>
  );
}
