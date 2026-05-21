import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

export type ExportMeta = {
  region: "USA" | "EU";
  country?: string;
  therapy: string;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function snap(node: HTMLElement) {
  return html2canvas(node, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
    windowWidth: 1280,
  });
}

function addCanvasAsPage(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  pageW: number,
  pageH: number,
  margin = 10,
) {
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2 - 8; // footer
  const ratio = canvas.width / canvas.height;
  let w = usableW;
  let h = w / ratio;
  if (h > usableH) {
    h = usableH;
    w = h * ratio;
  }
  const x = (pageW - w) / 2;
  const y = margin;
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", x, y, w, h, undefined, "FAST");
}

function drawFooter(pdf: jsPDF, page: number, total: number, meta: ExportMeta) {
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  pdf.setFontSize(8);
  pdf.setTextColor(110);
  const ctx = `${meta.region}${meta.country ? " · " + meta.country : ""} · ${meta.therapy}`;
  pdf.text(`Agilisium · Global Pricing Strategy · ${ctx}`, 10, pageH - 5);
  pdf.text(`Page ${page} / ${total}`, pageW - 10, pageH - 5, { align: "right" });
}

function buildCover(meta: ExportMeta): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText =
    "position:fixed;left:-99999px;top:0;width:1280px;height:720px;background:linear-gradient(135deg,#0c4a8a,#1e63d6);color:#fff;font-family:Inter,system-ui,sans-serif;padding:80px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;";
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  el.innerHTML = `
    <div>
      <div style="font-size:14px;letter-spacing:.3em;text-transform:uppercase;opacity:.8;">Agilisium</div>
      <div style="margin-top:8px;font-size:13px;opacity:.7;">Confidential · Client Pitch</div>
    </div>
    <div>
      <div style="font-size:56px;font-weight:600;line-height:1.1;">Global Pricing &amp; Market Access</div>
      <div style="margin-top:18px;font-size:24px;opacity:.9;">Oncology Launch Strategy — Biotech Client</div>
      <div style="margin-top:48px;display:flex;gap:12px;flex-wrap:wrap;">
        <span style="background:rgba(255,255,255,.18);padding:10px 18px;border-radius:999px;font-size:16px;">Region: ${meta.region === "USA" ? "🇺🇸 USA" : "🇪🇺 EU5"}</span>
        ${meta.country ? `<span style="background:rgba(255,255,255,.18);padding:10px 18px;border-radius:999px;font-size:16px;">Country: ${meta.country}</span>` : ""}
        <span style="background:rgba(255,255,255,.18);padding:10px 18px;border-radius:999px;font-size:16px;">Therapy: ${meta.therapy}</span>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;font-size:13px;opacity:.85;">
      <div>Generated ${date}</div>
      <div>© Agilisium · Internal &amp; Client Use Only</div>
    </div>
  `;
  document.body.appendChild(el);
  return el;
}

export async function exportDashboardPDF(
  root: HTMLElement,
  meta: ExportMeta,
) {
  // Allow recharts/layout to settle
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  await wait(200);

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  // Cover
  const cover = buildCover(meta);
  const coverCanvas = await snap(cover);
  cover.remove();
  addCanvasAsPage(pdf, coverCanvas, pageW, pageH, 0);

  // Section by section
  const sections = Array.from(
    root.querySelectorAll<HTMLElement>("[data-export-section]"),
  );
  const targets = sections.length ? sections : [root];

  for (const sec of targets) {
    const canvas = await snap(sec);
    pdf.addPage("a4", "landscape");
    addCanvasAsPage(pdf, canvas, pageW, pageH);
  }

  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    drawFooter(pdf, i, total, meta);
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const fname = `Agilisium-Pricing-${meta.region}${meta.country ? "-" + meta.country : ""}-${stamp}.pdf`;
  pdf.save(fname);
}
