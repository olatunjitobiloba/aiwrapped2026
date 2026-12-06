"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Copy, Check, Sparkles, RefreshCw } from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";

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
      <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-6 space-y-4 animate-pulse">
        <div className="h-5 w-44 rounded bg-white/[0.06]" />
        <div className="h-64 w-full rounded-xl bg-white/[0.04]" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#121216] p-10 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF5436]/15 text-[#FF5436]">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">
          Your AI Wrapped is ready to compile
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#8E8E98]">
          {hasAccounts
            ? "Generate your story deck across your connected AI accounts and tiers."
            : "Connect an AI account first (Claude Free, Claude Paid, ChatGPT, Gemini, DeepSeek) or generate a baseline preview."}
        </p>
        <motion.button
          type="button"
          onClick={onGenerate}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FF5436] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff664b] transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          Generate AI Wrapped
        </motion.button>
      </div>
    );
  }

  const slides = report.slides.length > 0 ? report.slides : [];
  const activeSlide = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];

  async function handleCopyCard() {
    if (!report) return;
    await navigator.clipboard.writeText(report.share_card_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-white">{report.headline}</h2>
          <p className="mt-0.5 font-mono text-xs tabular-nums text-[#8E8E98]">
            {report.mode === "technical" ? "Dev & Agent Lens" : "Everyday Lens"} ·{" "}
            {report.total_prompts.toLocaleString()} prompts · ~{report.hours_saved} hrs saved
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            onClick={handleCopyCard}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F4F6] hover:bg-white/[0.08] transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied card" : "Share Wrapped"}
          </motion.button>
          <motion.button
            type="button"
            onClick={onGenerate}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5436] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#ff664b] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </motion.button>
        </div>
      </div>

      {/* Story Deck Stage */}
      {activeSlide && (
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121216] p-6 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.5)]">
          {/* Progress Bars */}
          <div className="mb-8 flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => setSlideIdx(i)}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i === slideIdx ? "bg-[#FF5436]" : "bg-white/[0.12] hover:bg-white/[0.25]"
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={springFluid}
            >
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF5436]">
                {activeSlide.title}
              </p>
              <p className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-white tabular-nums">
                {activeSlide.stat}
              </p>
              <p className="mt-4 max-w-[54ch] text-sm sm:text-base text-[#8E8E98] leading-relaxed">
                {activeSlide.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between border-t border-white/[0.07] pt-5">
            <span className="font-mono text-xs tabular-nums text-[#8E8E98]">
              {slideIdx + 1} / {slides.length}
            </span>
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                onClick={() => setSlideIdx((prev) => Math.max(0, prev - 1))}
                disabled={slideIdx === 0}
                className="rounded-full border border-white/[0.1] bg-white/[0.04] p-2 text-white hover:bg-white/[0.08] disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                onClick={() => setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1))}
                disabled={slideIdx >= slides.length - 1}
                className="rounded-full border border-white/[0.1] bg-white/[0.04] p-2 text-white hover:bg-white/[0.08] disabled:opacity-35 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </div>
      )}

      {/* Provider Mix (Flat Editorial Hairline Rows — Zero Card-Inside-Card) */}
      {report.provider_breakdown.length > 0 && (
        <div className="border-t border-white/[0.08] pt-6">
          <h3 className="text-sm font-semibold text-white">Account &amp; tier breakdown</h3>
          <div className="mt-4 space-y-4">
            {report.provider_breakdown.map((item, idx) => (
              <div key={`${item.provider}-${idx}`} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-[#F4F4F6]">{item.account_label}</span>
                    <span className="font-mono text-[11px] uppercase text-[#8E8E98]">
                      {item.display_name} · {item.tier}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[#F4F4F6]">
                    {item.prompts_count} ({item.share_pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(3, item.share_pct)}%` }}
                    transition={springFluid}
                    className="h-full rounded-full bg-[#FF5436]"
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
