"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
  Pause,
  Play,
  Download,
  Receipt,
} from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";
import {
  ChromaAuraBackdrop,
  ConcentricRipples,
  KineticHeadline,
  KineticStat,
  MonthlyReceiptBars,
  RhythmBars,
} from "./wrapped-motion-layers";

const POSTER_THEMES: Record<
  string,
  { bg: string; ink: string; muted: string; bar: string; dark: boolean }
> = {
  indigo: {
    bg: "bg-white border-[#E6E2DA]",
    ink: "text-[#E25436]",
    muted: "text-[#6A6A6F]",
    bar: "bg-[#E25436]",
    dark: false,
  },
  violet: {
    bg: "bg-[#F4EFE6] border-[#DFD8CA]",
    ink: "text-[#C94326]",
    muted: "text-[#5E5B55]",
    bar: "bg-[#C94326]",
    dark: false,
  },
  emerald: {
    bg: "bg-[#ECF5F0] border-[#CFE5D8]",
    ink: "text-[#157A52]",
    muted: "text-[#3D5C4E]",
    bar: "bg-[#157A52]",
    dark: false,
  },
  amber: {
    bg: "bg-[#141416] border-[#141416]",
    ink: "text-[#FBBF24]",
    muted: "text-[#B8B8C4]",
    bar: "bg-[#FBBF24]",
    dark: true,
  },
};

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  hasAccounts: boolean;
}

const SLIDE_DURATION_MS = 6500;

function drawStoryPosterPng(report: WrappedReportPayload): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Obsidian backdrop with Spotify-style spectral Chroma Gradient glow
  ctx.fillStyle = "#141416";
  ctx.fillRect(0, 0, 1080, 1920);

  const grad = ctx.createRadialGradient(280, 380, 40, 540, 760, 880);
  grad.addColorStop(0, "rgba(226, 84, 54, 0.45)");
  grad.addColorStop(0.35, "rgba(245, 158, 11, 0.25)");
  grad.addColorStop(0.68, "rgba(16, 185, 129, 0.18)");
  grad.addColorStop(1, "rgba(20, 20, 22, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer hairline frame
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, 968, 1808);

  // Header badge
  ctx.fillStyle = "#FBBF24";
  ctx.font = "600 28px monospace";
  ctx.fillText("2026 AIWRAPPED", 104, 150);

  // Archetype
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 78px sans-serif";
  ctx.fillText(report.archetype, 104, 270, 870);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "400 32px sans-serif";
  ctx.fillText(report.club_name || "Late Night Builders Club", 104, 330, 870);

  // KPI cards
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fillRect(104, 410, 415, 210);
  ctx.fillRect(560, 410, 415, 210);

  ctx.fillStyle = "#9A9AA6";
  ctx.font = "600 24px monospace";
  ctx.fillText("TOP AI", 138, 468);
  ctx.fillText("TIME SAVED", 594, 468);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 46px sans-serif";
  ctx.fillText(report.top_provider, 138, 540, 350);
  ctx.fillText(`~${report.hours_saved} hrs`, 594, 540, 350);

  if ((report.total_spend_usd ?? 0) > 0) {
    ctx.fillStyle = "#34D399";
    ctx.font = "600 28px monospace";
    ctx.fillText(`2026 AI SPEND: $${report.total_spend_usd}`, 104, 685);
  }

  // Top AIs ranked list
  ctx.fillStyle = "#FBBF24";
  ctx.font = "600 26px monospace";
  ctx.fillText("YOUR TOP AI SERVICES", 104, 780);

  const topList = report.provider_breakdown.slice(0, 5);
  topList.forEach((item, idx) => {
    const y = 855 + idx * 120;
    ctx.fillStyle = "#E25436";
    ctx.font = "700 42px monospace";
    ctx.fillText(`0${idx + 1}`, 104, y);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 40px sans-serif";
    ctx.fillText(item.display_name, 190, y, 520);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 26px monospace";
    ctx.fillText(`${item.share_pct}% (${item.tier})`, 740, y);
  });

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(104, 1690, 872, 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 30px monospace";
  ctx.fillText("aiwrapped2026.vercel.app", 104, 1765);

  return canvas.toDataURL("image/png");
}

export function WrappedDeck({ report, loading, onGenerate, hasAccounts }: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [copied, setCopied] = useState(false);

  const slides = report?.slides ?? [];

  useEffect(() => {
    if (!autoPlay || slides.length <= 1) return;
    const timer = setTimeout(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, autoPlay, slides.length]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4 animate-pulse">
        <div className="h-5 w-44 rounded bg-[#EFECE6]" />
        <div className="h-64 w-full rounded-xl bg-[#F7F4EE]" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D5CFC4] bg-white p-10 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E25436]/12 text-[#E25436]">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#141416]">
          Your 2026 AIwrapped is ready
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6A6A6F]">
          {hasAccounts
            ? "Generate your full 7-part story across all the AI accounts you connected."
            : "Connect Gmail or add an AI account first, or click below to preview."}
        </p>
        <motion.button
          type="button"
          onClick={onGenerate}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#E25436] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf482c] transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          Generate AIwrapped
        </motion.button>
      </div>
    );
  }

  const activeSlide = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];
  const theme = POSTER_THEMES[activeSlide?.accent ?? "indigo"] ?? POSTER_THEMES.indigo;

  async function handleCopyCard() {
    if (!report) return;
    await navigator.clipboard.writeText(report.share_card_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadStoryPng() {
    if (!report) return;
    const dataUrl = drawStoryPosterPng(report);
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = "aiwrapped-2026-story.png";
    link.href = dataUrl;
    link.click();
  }

  const monthlyCounts = report.monthly_activity ?? [2, 3, 4, 3, 5, 4, 6, 5, 7, 9, 8, 6];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#141416]">
            {report.headline}
          </h2>
          <p className="mt-0.5 text-xs text-[#6A6A6F]">
            {report.total_prompts.toLocaleString()} questions asked · about {report.hours_saved} hours saved
            {(report.total_spend_usd ?? 0) > 0 ? ` · $${report.total_spend_usd} spent in 2026` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={handleDownloadStoryPng}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#F7F4EE] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#E25436]" />
            Download 9:16 Story PNG
          </motion.button>
          <motion.button
            type="button"
            onClick={handleCopyCard}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#F7F4EE] transition-colors"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied card" : "Share Wrapped"}
          </motion.button>
          <motion.button
            type="button"
            onClick={onGenerate}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E25436] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#cf482c] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </motion.button>
        </div>
      </div>

      {/* Spotify-Wrapped Data-Driven Story Stage */}
      {activeSlide && (
        <div
          className={`relative overflow-hidden rounded-2xl border ${theme.bg} p-6 sm:p-10 shadow-[0_20px_60px_rgba(20,20,22,0.06)] transition-colors duration-300`}
        >
          <ChromaAuraBackdrop dark={theme.dark} />
          <ConcentricRipples dark={theme.dark} />

          <div className="relative z-10 mb-8 flex gap-1.5">
            {slides.map((s, i) => {
              const isPast = i < slideIdx;
              const isCurrent = i === slideIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${i + 1}: ${s.title}`}
                  onClick={() => setSlideIdx(i)}
                  className={`relative h-1.5 flex-1 overflow-hidden rounded-full ${
                    theme.dark ? "bg-white/15" : "bg-black/10"
                  }`}
                >
                  {isPast && <span className={`absolute inset-0 ${theme.bar}`} />}
                  {isCurrent && (
                    <motion.span
                      key={`${s.id}-${autoPlay}`}
                      initial={{ width: "0%" }}
                      animate={{ width: autoPlay ? "100%" : "45%" }}
                      transition={{
                        duration: autoPlay ? SLIDE_DURATION_MS / 1000 : 0.3,
                        ease: "linear",
                      }}
                      className={`absolute inset-y-0 left-0 ${theme.bar}`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.985 }}
              transition={springFluid}
              className="relative z-10 space-y-3"
            >
              <div className="flex items-center justify-between gap-4">
                <p className={`font-mono text-[11px] uppercase tracking-widest ${theme.ink}`}>
                  {activeSlide.title}
                </p>
                <RhythmBars dark={theme.dark} />
              </div>

              <div
                className={`text-[clamp(1.85rem,4.5vw,3.35rem)] font-semibold tracking-[-0.03em] leading-[1.04] tabular-nums ${
                  theme.dark ? "text-white" : "text-[#141416]"
                }`}
              >
                {/^\d/.test(activeSlide.stat) ? (
                  <KineticStat value={activeSlide.stat} />
                ) : (
                  <KineticHeadline text={activeSlide.stat} />
                )}
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.18, duration: 0.35 }}
                className={`max-w-[54ch] text-sm sm:text-base leading-relaxed ${theme.muted}`}
              >
                {activeSlide.subtitle}
              </motion.p>

              {activeSlide.detail && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, ...springFluid }}
                  className={`pt-2 font-mono text-xs ${theme.ink}`}
                >
                  {activeSlide.detail}
                </motion.p>
              )}
            </motion.div>
          </AnimatePresence>

          <div
            className={`relative z-10 mt-10 flex items-center justify-between border-t pt-5 ${
              theme.dark ? "border-white/10" : "border-black/10"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`font-mono text-xs tabular-nums ${theme.muted}`}>
                {slideIdx + 1} / {slides.length}
              </span>
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                aria-label={autoPlay ? "Pause story" : "Play story"}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                  theme.dark
                    ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                    : "border-black/15 bg-black/[0.03] text-[#141416] hover:bg-black/[0.08]"
                }`}
              >
                {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoPlay ? "Pause" : "Play"}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                onClick={() => setSlideIdx((prev) => Math.max(0, prev - 1))}
                disabled={slideIdx === 0}
                className={`rounded-full border p-2 disabled:opacity-35 transition-colors ${
                  theme.dark
                    ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                    : "border-black/15 bg-black/[0.03] text-[#141416] hover:bg-black/[0.08]"
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                onClick={() => setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1))}
                disabled={slideIdx >= slides.length - 1}
                className={`rounded-full border p-2 disabled:opacity-35 transition-colors ${
                  theme.dark
                    ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
                    : "border-black/15 bg-black/[0.03] text-[#141416] hover:bg-black/[0.08]"
                }`}
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </div>
      )}

      {/* In-Depth Insights Grid + 12-Month Receipt Card */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 12-Month Receipt Card (from Spotify Wrapped pipeline) */}
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141416]">Your 2026 receipt</h3>
            <Receipt className="h-4 w-4 text-[#E25436]" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#FBF8F3] p-3 border border-[#EFECE6]">
              <span className="text-[#6A6A6F]">First seen</span>
              <p className="mt-1 font-mono font-semibold text-[#141416]">
                {report.first_seen_label || "Jan 2026"}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF8F3] p-3 border border-[#EFECE6]">
              <span className="text-[#6A6A6F]">Peak month</span>
              <p className="mt-1 font-mono font-semibold text-[#E25436]">
                {report.peak_month || "October"}
              </p>
            </div>
          </div>
          <MonthlyReceiptBars counts={monthlyCounts} />
        </div>

        {/* What You Used AI For */}
        {report.top_purposes && report.top_purposes.length > 0 && (
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#141416]">What you used AI for</h3>
            <div className="space-y-3">
              {report.top_purposes.map((p, idx) => (
                <div key={p.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#141416]">{p.label}</span>
                    <span className="font-mono tabular-nums text-[#6A6A6F]">{p.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${p.pct}%` }}
                      transition={{ ...springFluid, delay: idx * 0.08 }}
                      className="h-full rounded-full bg-[#141416]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rhythm & Streak */}
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 flex flex-col justify-between gap-4">
          <h3 className="text-sm font-semibold text-[#141416]">Your AI rhythm</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#FBF8F3] p-4 border border-[#EFECE6]">
              <div className="flex items-center gap-1.5 text-xs text-[#6A6A6F]">
                <Clock className="h-3.5 w-3.5 text-[#E25436]" />
                Peak window
              </div>
              <p className="mt-2 text-base font-semibold text-[#141416]">
                {report.peak_window ?? "9:00 PM to 11:30 PM"}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF8F3] p-4 border border-[#EFECE6]">
              <div className="flex items-center gap-1.5 text-xs text-[#6A6A6F]">
                <Flame className="h-3.5 w-3.5 text-[#E25436]" />
                Longest streak
              </div>
              <p className="mt-2 font-mono text-base font-semibold tabular-nums text-[#141416]">
                {report.longest_streak_days ?? 14} days
              </p>
            </div>
          </div>
          <p className="text-xs text-[#6A6A6F]">{report.tier_note}</p>
        </div>
      </div>

      {report.provider_breakdown.length > 0 && (
        <div className="border-t border-[#E6E2DA] pt-6">
          <h3 className="text-sm font-semibold text-[#141416]">Your AI accounts</h3>
          <div className="mt-4 space-y-4">
            {report.provider_breakdown.map((item, idx) => (
              <div key={`${item.provider}-${idx}`} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-[#141416]">{item.account_label}</span>
                    <span className="font-mono text-[11px] uppercase text-[#6A6A6F]">
                      {item.display_name} · {item.tier}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[#141416]">
                    {item.prompts_count} ({item.share_pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(3, item.share_pct)}%` }}
                    transition={springFluid}
                    className="h-full rounded-full bg-[#E25436]"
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
