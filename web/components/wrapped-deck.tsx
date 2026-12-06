"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Check, Sparkles, RefreshCw } from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";

const ACCENT_STYLES: Record<string, string> = {
  indigo: "from-indigo-600 via-indigo-700 to-slate-900 border-indigo-400/30",
  violet: "from-violet-600 via-purple-700 to-slate-900 border-violet-400/30",
  emerald: "from-emerald-600 via-teal-700 to-slate-900 border-emerald-400/30",
  amber: "from-amber-500 via-orange-600 to-slate-900 border-amber-400/30",
};

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  hasAccounts: boolean;
}

export function WrappedDeck({ report, loading, onGenerate, hasAccounts }: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 animate-pulse">
        <div className="h-6 w-48 rounded bg-slate-200" />
        <div className="h-56 w-full rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Sparkles className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">Your AI Wrapped is Ready to Generate</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          {hasAccounts
            ? "Click below to generate your Spotify-Wrapped-style story across your connected AI accounts."
            : "Add at least one AI account (e.g. Claude Free, ChatGPT, Gemini, or Antigravity) or generate a baseline preview."}
        </p>
        <button
          type="button"
          onClick={onGenerate}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition"
        >
          <Sparkles className="h-4 w-4" />
          Generate My AI Wrapped
        </button>
      </div>
    );
  }

  const slides = report.slides.length > 0 ? report.slides : [];
  const activeSlide = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];
  const gradient = ACCENT_STYLES[activeSlide?.accent ?? "indigo"] ?? ACCENT_STYLES.indigo;

  async function handleCopyCard() {
    if (!report) return;
    await navigator.clipboard.writeText(report.share_card_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Top Story Card */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{report.headline}</h2>
          <p className="text-xs text-slate-500">
            {report.mode === "technical" ? "Dev & Agent Lens" : "Everyday Lens"} ·{" "}
            {report.total_prompts.toLocaleString()} prompts · ~{report.hours_saved} hrs saved
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied Card" : "Share Wrapped"}
          </button>
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {activeSlide && (
        <div
          className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${gradient} p-6 sm:p-10 text-white shadow-xl`}
        >
          {/* Story Progress Bars */}
          <div className="mb-8 flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => setSlideIdx(i)}
                className={`h-1.5 flex-1 rounded-full transition ${
                  i === slideIdx ? "bg-white" : "bg-white/30 hover:bg-white/50"
                }`}
              />
            ))}
          </div>

          <p className="text-xs font-bold uppercase tracking-widest text-white/80">
            {activeSlide.title}
          </p>
          <p className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight">
            {activeSlide.stat}
          </p>
          <p className="mt-4 max-w-xl text-sm sm:text-base text-white/90 leading-relaxed">
            {activeSlide.subtitle}
          </p>

          <div className="mt-8 flex items-center justify-between">
            <span className="text-xs text-white/70">
              Slide {slideIdx + 1} of {slides.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => Math.max(0, prev - 1))}
                disabled={slideIdx === 0}
                className="rounded-full bg-white/15 p-2 hover:bg-white/25 disabled:opacity-40 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1))}
                disabled={slideIdx >= slides.length - 1}
                className="rounded-full bg-white/15 p-2 hover:bg-white/25 disabled:opacity-40 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Provider Breakdown Table */}
      {report.provider_breakdown.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Your AI Mix Across Accounts</h3>
          <div className="mt-4 space-y-3">
            {report.provider_breakdown.map((item, idx) => (
              <div key={`${item.provider}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{item.account_label}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.display_name} · {item.tier.toUpperCase()}
                    </span>
                  </div>
                  <span className="font-mono text-slate-600">
                    {item.prompts_count} prompts ({item.share_pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.max(4, item.share_pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
