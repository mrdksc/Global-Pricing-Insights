import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Download, Loader2 } from "lucide-react";
import { exportDashboardPDF } from "@/lib/export-pdf";
import { ProductDashboard } from "@/components/dashboard/ProductDashboard";
import { PRODUCTS, type ProductKey } from "@/data/pricing";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  const [product, setProduct] = useState<ProductKey>("Rina-S");
  const mainRef = useRef<HTMLElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!mainRef.current || exporting) return;
    setExporting(true);
    try {
      await exportDashboardPDF(mainRef.current, {
        region: "USA",
        therapy: product,
      });
    } catch (e) {
      console.error("PDF export failed", e);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--primary-soft)]/40">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                Executive Cockpit — Global Pricing & Market Access
              </h1>
              <p className="text-xs text-muted-foreground">
                Oncology · Rina-S · Peto · Powered by Agilisium
              </p>
            </div>
          </div>
          <button
            data-export-hide
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? "Generating…" : "Export PDF"}
          </button>
        </div>

        {/* Product tabs */}
        <div className="mx-auto max-w-7xl px-6 pb-0">
          <div className="flex gap-1 border-b border-transparent">
            {PRODUCTS.map((p) => (
              <button
                key={p.key}
                onClick={() => setProduct(p.key)}
                className={`relative px-6 py-3 text-sm font-semibold transition ${
                  product === p.key
                    ? "text-[var(--primary-deep)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="flex flex-col items-start">
                  <span>{p.label}</span>
                  <span className="text-[10px] font-normal text-muted-foreground">{p.full}</span>
                </div>
                {product === p.key && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main ref={mainRef} className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        <ProductDashboard key={product} product={product} />

        <footer className="pb-4 pt-2 text-center text-xs text-muted-foreground">
          © Agilisium · Global Pricing Strategy Dashboard
        </footer>
      </main>
    </div>
  );
}
