"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { BrandMark } from "./brand-logo";

const RECEIPT_THEMES = [
  {
    id: "paper",
    name: "Classic Paper",
    bgClass: "bg-[#F4F1EA] text-[#18181B] border-[#D6D3CB]",
    mutedClass: "text-[#52525B]",
    dividerClass: "border-[#18181B]/25",
    fillHex: "#F4F1EA",
    inkHex: "#18181B",
    subHex: "#52525B",
  },
  {
    id: "thermal",
    name: "Midnight Ink",
    bgClass: "bg-[#141418] text-white border-white/15",
    mutedClass: "text-zinc-400",
    dividerClass: "border-white/20",
    fillHex: "#141418",
    inkHex: "#FFFFFF",
    subHex: "#A1A1AA",
  },
  {
    id: "mint",
    name: "Mint Receipt",
    bgClass: "bg-[#E6F4EC] text-[#064E3B] border-[#A7F3D0]",
    mutedClass: "text-[#047857]",
    dividerClass: "border-[#064E3B]/25",
    fillHex: "#E6F4EC",
    inkHex: "#064E3B",
    subHex: "#047857",
  },
];

export function AIReceiptCard({ report }: { report: WrappedReportPayload }) {
  const [themeIdx, setThemeIdx] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const theme = RECEIPT_THEMES[themeIdx % RECEIPT_THEMES.length];
  const topItems =
    report.life_categories && report.life_categories.length > 0
      ? report.life_categories.slice(0, 5).map((c) => ({
          name: c.name,
          pct: c.share_pct,
        }))
      : report.provider_breakdown.slice(0, 5).map((p) => ({
          name: p.display_name,
          pct: p.share_pct,
        }));

  async function handleDownloadReceipt() {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 1280;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = theme.fillHex;
      ctx.fillRect(0, 0, 720, 1280);

      // Border frame
      ctx.strokeStyle = theme.subHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, 648, 1208);

      ctx.fillStyle = theme.inkHex;
      ctx.textAlign = "center";
      ctx.font = "800 40px monospace";
      ctx.fillText("AI-WRAPPED RECEIPT", 360, 120);

      ctx.fillStyle = theme.subHex;
      ctx.font = "600 20px monospace";
      ctx.fillText("ORDER #2026  ·  FULL-YEAR LOG", 360, 162);

      ctx.textAlign = "left";
      ctx.strokeStyle = theme.subHex;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(68, 200);
      ctx.lineTo(652, 200);
      ctx.stroke();

      ctx.fillStyle = theme.subHex;
      ctx.font = "700 18px monospace";
      ctx.fillText("QTY  ITEM / TOPIC", 72, 240);
      ctx.textAlign = "right";
      ctx.fillText("SHARE", 648, 240);

      topItems.forEach((item, idx) => {
        const y = 310 + idx * 72;
        ctx.textAlign = "left";
        ctx.fillStyle = theme.inkHex;
        ctx.font = "700 24px monospace";
        ctx.fillText(`0${idx + 1}   ${item.name.slice(0, 26).toUpperCase()}`, 72, y);
        ctx.textAlign = "right";
        ctx.fillText(`${item.pct}%`, 648, y);
      });

      ctx.beginPath();
      ctx.moveTo(68, 700);
      ctx.lineTo(652, 700);
      ctx.stroke();
      ctx.setLineDash([]);

      const metaRows = [
        ["TOTAL MESSAGES", report.total_prompts.toLocaleString()],
        ["GLOBAL RANK", report.global_rank?.percentile || "Top 3.8%"],
        ["AI SCORE", `${report.global_rank?.score ?? 88}/100`],
        ["PERSONA", report.archetype.toUpperCase()],
        ["BUSIEST MONTH", (report.peak_month || "October").toUpperCase()],
      ];

      metaRows.forEach(([k, v], idx) => {
        const y = 760 + idx * 54;
        ctx.textAlign = "left";
        ctx.fillStyle = theme.subHex;
        ctx.font = "600 20px monospace";
        ctx.fillText(k, 72, y);
        ctx.textAlign = "right";
        ctx.fillStyle = theme.inkHex;
        ctx.font = "700 22px monospace";
        ctx.fillText(v, 648, y);
      });

      // Barcode stripes
      ctx.fillStyle = theme.inkHex;
      for (let i = 0; i < 42; i++) {
        const w = i % 3 === 0 ? 6 : i % 2 === 0 ? 3 : 2;
        ctx.fillRect(110 + i * 12, 1070, w, 64);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = theme.subHex;
      ctx.font = "600 20px monospace";
      ctx.fillText("aiwrapped2026.vercel.app", 360, 1185);

      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob((b) => res(b), "image/png")
      );
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = `ai-wrapped-receipt-${theme.id}.png`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {RECEIPT_THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeIdx(idx)}
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors ${
                themeIdx === idx
                  ? "bg-white text-[#0D0D0F] font-bold"
                  : "border border-white/15 bg-white/[0.05] text-zinc-300 hover:text-white"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleDownloadReceipt()}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0D0D0F] hover:bg-zinc-200 disabled:opacity-60 transition-colors"
        >
          <Download className="h-3 w-3" />
          {downloading ? "Saving..." : "Download Receipt"}
        </button>
      </div>

      {/* Thermal Receipt Preview */}
      <div className={`rounded-2xl border p-5 font-mono text-xs shadow-xl ${theme.bgClass}`}>
        <div className={`border-b border-dashed pb-3 text-center ${theme.dividerClass}`}>
          <p className="text-sm font-black tracking-widest">AI-WRAPPED RECEIPT</p>
          <p className={`text-[10px] mt-0.5 ${theme.mutedClass}`}>
            ORDER #2026 · {report.top_provider.toUpperCase()} + STACK
          </p>
        </div>

        <div className={`divide-y divide-dashed border-b border-dashed py-3 ${theme.dividerClass}`}>
          <div className={`flex justify-between pb-1.5 text-[10px] font-bold ${theme.mutedClass}`}>
            <span>QTY · TOPIC</span>
            <span>SHARE</span>
          </div>
          {topItems.map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="flex justify-between py-1.5 gap-2">
              <span className="truncate">
                0{idx + 1} · {item.name.toUpperCase()}
              </span>
              <span className="font-bold shrink-0">{item.pct}%</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 pt-3 text-[11px]">
          <div className="flex justify-between">
            <span className={theme.mutedClass}>MESSAGES SENT</span>
            <span className="font-bold">{report.total_prompts.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className={theme.mutedClass}>GLOBAL RANK</span>
            <span className="font-bold">{report.global_rank?.percentile || "Top 3.8%"}</span>
          </div>
          <div className="flex justify-between">
            <span className={theme.mutedClass}>BUSIEST MONTH</span>
            <span className="font-bold">{(report.peak_month || "October").toUpperCase()}</span>
          </div>
        </div>

        {/* Receipt Barcode */}
        <div aria-hidden="true" className="mt-4 flex h-7 items-stretch justify-center gap-[2px] opacity-80">
          {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 3, 2, 1].map((w, i) => (
            <span
              key={i}
              style={{ width: `${w * 2}px` }}
              className="h-full bg-current"
            />
          ))}
        </div>
        <div className={`mt-2 flex items-center justify-center gap-1.5 text-[10px] ${theme.mutedClass}`}>
          <BrandMark size={15} />
          <span>aiwrapped2026.vercel.app</span>
        </div>
      </div>
    </div>
  );
}
