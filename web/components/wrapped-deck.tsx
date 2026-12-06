"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toPng } from "html-to-image";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
  Play,
  Pause,
  Download,
} from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";

const POSTER_THEMES: Record<
  string,
  { bg: string; ink: string; muted: string; bar: string; dark: boolean; hexBg: string }
> = {
  indigo: {
    bg: "bg-[#121216] border-white/10",
    ink: "text-[#FF5436]",
    muted: "text-[#9A9AA6]",
    bar: "bg-[#FF5436]",
    dark: true,
    hexBg: "#121216",
  },
  violet: {
    bg: "bg-[#FBF8F3] border-[#E6E2DA]",
    ink: "text-[#E25436]",
    muted: "text-[#6A6A6F]",
    bar: "bg-[#E25436]",
    dark: false,
    hexBg: "#FBF8F3",
  },
  emerald: {
    bg: "bg-[#0B1F17] border-emerald-400/20",
    ink: "text-[#34D399]",
    muted: "text-emerald-100/75",
    bar: "bg-[#34D399]",
    dark: true,
    hexBg: "#0B1F17",
  },
  amber: {
    bg: "bg-[#19140B] border-amber-300/20",
    ink: "text-[#FBBF24]",
    muted: "text-amber-100/75",
    bar: "bg-[#FBBF24]",
    dark: true,
    hexBg: "#19140B",
  },
};

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  hasAccounts: boolean;
}

const SLIDE_DURATION_MS = 6500;

export function WrappedDeck({
  report,
  loading,
  onGenerate,
  hasAccounts,
}: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const slides = report?.slides ?? [];

  useEffect(() => {
    setSlideIdx(0);
  }, [report?.headline, report?.total_prompts]);

  useEffect(() => {
    if (slides.length <= 1) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSlideIdx((prev) => Math.max(0, prev - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slides.length]);

  useEffect(() => {
    if (!autoPlay || slides.length <= 1) return;
    const timer = setTimeout(() => {
      setSlideIdx((prev) => {
        if (prev >= slides.length - 1) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, autoPlay, slides.length]);

  if (loading) {
    return (
      <div className="mx-auto aspect-[9/16] w-full max-w-[390px] rounded-3xl border border-[#E6E2DA] bg-white p-6 animate-pulse" />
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
            ? "Generate your 9:16 story cards across all the emails and AI services you added."
            : "Add an email and AI service first, or click below to preview."}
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
  const isCollageSlide = slideIdx === slides.length - 1;

  async function handleCopyCard() {
    if (!report) return;
    await navigator.clipboard.writeText(report.share_card_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadPng() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: theme.hexBg,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `aiwrapped-2026-slide-${slideIdx + 1}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#141416]">
            {report.headline}
          </h2>
          <p className="mt-0.5 text-xs text-[#6A6A6F]">
            {report.total_prompts.toLocaleString()} questions asked · about {report.hours_saved}{" "}
            hours saved
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={() => {
              if (slideIdx >= slides.length - 1) setSlideIdx(0);
              setAutoPlay((p) => !p);
            }}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#F7F4EE] transition-colors"
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlay ? "Pause" : "Play story"}
          </motion.button>
          <motion.button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141416] hover:bg-[#F7F4EE] disabled:opacity-60 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#E25436]" />
            {downloading ? "Saving..." : "Download PNG"}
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
            {copied ? "Copied" : "Copy text"}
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

      {/* Strict 9:16 Spotify Story Card Stage */}
      {activeSlide && (
        <div className="flex flex-col items-center gap-4">
          <div
            ref={cardRef}
            className={`relative flex aspect-[9/16] w-full max-w-[390px] flex-col justify-between overflow-hidden rounded-3xl border ${theme.bg} p-6 sm:p-7 shadow-[0_24px_70px_rgba(20,20,22,0.16)] transition-colors duration-300`}
          >
            {/* Segmented Story Progress Bars */}
            <div className="space-y-3">
              <div className="flex gap-1.5">
                {slides.map((s, i) => {
                  const isDone = i < slideIdx;
                  const isCurrent = i === slideIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${i + 1}: ${s.title}`}
                      onClick={() => setSlideIdx(i)}
                      className={`relative h-1 flex-1 overflow-hidden rounded-full ${
                        theme.dark ? "bg-white/15" : "bg-black/10"
                      }`}
                    >
                      {isDone && <span className={`absolute inset-0 ${theme.bar}`} />}
                      {isCurrent && (
                        <motion.span
                          key={`${s.id}-${autoPlay}`}
                          initial={{ width: autoPlay ? "0%" : "100%" }}
                          animate={{ width: "100%" }}
                          transition={
                            autoPlay
                              ? { duration: SLIDE_DURATION_MS / 1000, ease: "linear" }
                              : springFluid
                          }
                          className={`absolute inset-y-0 left-0 ${theme.bar}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
                <span className={theme.ink}>AIwrapped 2026</span>
                <span className={theme.muted}>
                  {slideIdx + 1} / {slides.length}
                </span>
              </div>
            </div>

            {/* Center Kinetic Content or Final 2026 Summary Collage */}
            <AnimatePresence mode="wait">
              {isCollageSlide ? (
                <motion.div
                  key="collage-card"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={springFluid}
                  className="my-auto space-y-3"
                >
                  <p className={`font-mono text-[10px] uppercase tracking-widest ${theme.ink}`}>
                    2026 Summary Collage
                  </p>
                  <h3 className="text-2xl font-semibold tracking-tight leading-tight text-white">
                    {report.archetype}
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 pt-2 text-left">
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Top AI</p>
                      <p className="mt-1 text-sm font-semibold text-white">{report.top_provider}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Latest Bedtime</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#FBBF24]">
                        {report.latest_bedtime ?? "01:42 AM"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Corrections</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        {report.correction_count ?? 14} times
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.06] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Hours Saved</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        ~{report.hours_saved} hrs
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">
                      Most Ambitious Abandoned Project
                    </p>
                    <p className="mt-1 text-xs font-medium text-white">
                      {report.abandoned_project ?? "Weekend automation bot"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">
                      Your Year as a Book
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#FBBF24]">
                      &ldquo;{report.book_title}&rdquo;
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={springSnappy}
                  className="my-auto space-y-4"
                >
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...springFluid, delay: 0.03 }}
                    className={`font-mono text-[11px] uppercase tracking-widest ${theme.ink}`}
                  >
                    {activeSlide.title}
                  </motion.p>
                  <motion.p
                    initial={{ opacity: 0, y: 18, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...springFluid, delay: 0.09 }}
                    className={`text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.06] tabular-nums ${
                      theme.dark ? "text-white" : "text-[#141416]"
                    }`}
                  >
                    {activeSlide.stat}
                  </motion.p>
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...springFluid, delay: 0.16 }}
                    className={`text-sm leading-relaxed ${theme.muted}`}
                  >
                    {activeSlide.subtitle}
                  </motion.p>
                  {activeSlide.detail && (
                    <motion.p
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...springFluid, delay: 0.22 }}
                      className={`pt-2 font-mono text-xs ${theme.ink}`}
                    >
                      {activeSlide.detail}
                    </motion.p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Branding */}
            <div
              className={`flex items-center justify-between border-t pt-4 font-mono text-[10px] ${
                theme.dark ? "border-white/10 text-[#9A9AA6]" : "border-black/10 text-[#6A6A6F]"
              }`}
            >
              <span>aiwrapped2026.vercel.app</span>
              <span>{report.club_name ?? "Late Night Builders"}</span>
            </div>
          </div>

          {/* Story Prev/Next Controls */}
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={springSnappy}
              onClick={() => setSlideIdx((prev) => Math.max(0, prev - 1))}
              disabled={slideIdx === 0}
              aria-label="Previous slide"
              className="rounded-full border border-[#E6E2DA] bg-white p-2.5 text-[#141416] hover:bg-[#F7F4EE] disabled:opacity-35 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <span className="font-mono text-xs tabular-nums text-[#6A6A6F]">
              {slideIdx + 1} / {slides.length}
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={springSnappy}
              onClick={() => setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1))}
              disabled={slideIdx >= slides.length - 1}
              aria-label="Next slide"
              className="rounded-full border border-[#E6E2DA] bg-white p-2.5 text-[#141416] hover:bg-[#F7F4EE] disabled:opacity-35 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      )}

      {/* In-Depth Insights Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {report.top_purposes && report.top_purposes.length > 0 && (
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#141416]">What you used AI for</h3>
            <div className="space-y-3">
              {report.top_purposes.map((p) => (
                <div key={p.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#141416]">{p.label}</span>
                    <span className="font-mono tabular-nums text-[#6A6A6F]">{p.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${p.pct}%` }}
                      transition={springFluid}
                      className="h-full rounded-full bg-[#141416]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 flex flex-col justify-between gap-4">
          <h3 className="text-sm font-semibold text-[#141416]">Your AI rhythm</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#FBF8F3] p-4 border border-[#EFECE6]">
              <div className="flex items-center gap-1.5 text-xs text-[#6A6A6F]">
                <Clock className="h-3.5 w-3.5 text-[#E25436]" />
                Latest bedtime
              </div>
              <p className="mt-2 font-mono text-base font-semibold text-[#141416]">
                {report.latest_bedtime ?? "01:42 AM"}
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
