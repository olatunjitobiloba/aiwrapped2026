"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
  Pause,
  Play,
  Receipt,
} from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";
import { ChromaShaderCanvas } from "./chroma-shader-canvas";
import {
  KineticHeadline,
  KineticStat,
  MonthlyReceiptBars,
} from "./wrapped-motion-layers";

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  hasAccounts: boolean;
}

const SLIDE_DURATION_MS = 6500;

async function captureStoryPngBlob(
  report: WrappedReportPayload,
  shaderCanvas: HTMLCanvasElement | null
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#141416";
  ctx.fillRect(0, 0, 1080, 1920);

  // Composite live WebGL shader frame if available
  if (shaderCanvas && shaderCanvas.width > 0 && shaderCanvas.height > 0) {
    try {
      ctx.drawImage(shaderCanvas, 0, 0, 1080, 1920);
    } catch {
      // Fall back to radial gradient below
    }
  } else {
    const grad = ctx.createRadialGradient(280, 380, 40, 540, 760, 880);
    grad.addColorStop(0, "rgba(226, 84, 54, 0.55)");
    grad.addColorStop(0.4, "rgba(245, 158, 11, 0.28)");
    grad.addColorStop(0.75, "rgba(16, 185, 129, 0.2)");
    grad.addColorStop(1, "rgba(20, 20, 22, 0.95)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);
  }

  // Contrast vignette scrim matching the live 9:16 story player
  const scrim = ctx.createRadialGradient(540, 960, 120, 540, 960, 1100);
  scrim.addColorStop(0, "rgba(10, 10, 12, 0.45)");
  scrim.addColorStop(1, "rgba(10, 10, 12, 0.85)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer hairline frame
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, 968, 1808);

  // Header
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 28px monospace";
  ctx.fillText("2026 AIWRAPPED", 104, 150);

  // Archetype
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 74px sans-serif";
  ctx.fillText(report.archetype, 104, 270, 870);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "400 32px sans-serif";
  ctx.fillText(report.club_name || "Late Night Builders Club", 104, 330, 870);

  // KPI cards
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(104, 410, 415, 210);
  ctx.fillRect(560, 410, 415, 210);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 24px monospace";
  ctx.fillText("TOP AI", 138, 468);
  ctx.fillText("TIME SAVED", 594, 468);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 46px sans-serif";
  ctx.fillText(report.top_provider, 138, 540, 350);
  ctx.fillText(`about ${report.hours_saved} hrs`, 594, 540, 350);

  // Top AIs ranked list
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 26px monospace";
  ctx.fillText("YOUR TOP AI SERVICES", 104, 750);

  const topList = report.provider_breakdown.slice(0, 5);
  topList.forEach((item, idx) => {
    const y = 830 + idx * 124;
    ctx.fillStyle = "#A5B4FC";
    ctx.font = "700 42px monospace";
    ctx.fillText(`0${idx + 1}`, 104, y);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 40px sans-serif";
    ctx.fillText(item.display_name, 190, y, 520);

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "500 26px monospace";
    ctx.fillText(`${item.share_pct}% (${item.tier})`, 740, y);
  });

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(104, 1690, 872, 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 30px monospace";
  ctx.fillText("aiwrapped2026.vercel.app", 104, 1765);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export function WrappedDeck({ report, loading, onGenerate, hasAccounts }: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isHolding, setIsHolding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdStartRef = useRef<number>(0);

  const slides = report?.slides ?? [];
  const isPlaying = autoPlay && !isHolding;

  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const timer = setTimeout(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, isPlaying, slides.length]);

  if (loading) {
    return (
      <div className="mx-auto aspect-[9/16] w-full max-w-[400px] rounded-[28px] border border-white/15 bg-white/[0.06] p-6 animate-pulse" />
    );
  }

  if (!report) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/[0.14] bg-[#161618]/80 backdrop-blur-xl p-10 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.07] text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-lg font-bold tracking-tight text-white">
          Your 2026 AIwrapped is ready
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
          {hasAccounts
            ? "Play your 9:16 story across every AI you imported."
            : "Paste a reply from any AI first, or click below to preview."}
        </p>
        <motion.button
          type="button"
          onClick={onGenerate}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          Generate AIwrapped
        </motion.button>
      </div>
    );
  }

  const activeSlide = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];

  async function handleCopyCard() {
    if (!report) return;
    await navigator.clipboard.writeText(report.share_card_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShareStory() {
    if (!report) return;
    setSharing(true);
    try {
      const blob = await captureStoryPngBlob(report, shaderCanvasRef.current);
      if (!blob) return;

      const file = new File([blob], "aiwrapped-2026-story.png", { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
      };

      if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: "My 2026 AIwrapped",
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = "aiwrapped-2026-story.png";
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setSharing(false);
    }
  }

  function handlePointerDown() {
    holdStartRef.current = Date.now();
    setIsHolding(true);
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    const elapsed = Date.now() - holdStartRef.current;
    setIsHolding(false);

    // Quick tap (< 220ms) navigates left 35% -> prev, right 65% -> next
    if (elapsed < 220 && slides.length > 1) {
      const target = e.target as HTMLElement;
      if (target.closest("button")) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.35) {
        setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
      } else {
        setSlideIdx((prev) => (prev + 1) % slides.length);
      }
    }
  }

  const monthlyCounts = report.monthly_activity ?? [2, 3, 4, 3, 5, 4, 6, 5, 7, 9, 8, 6];

  return (
    <div className="space-y-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.025em] text-white">
            {report.headline}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tap left or right on the story, or press and hold to pause.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={handleCopyCard}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.10] transition-colors"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied text" : "Copy text"}
          </motion.button>
          <motion.button
            type="button"
            onClick={onGenerate}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.10] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Replay
          </motion.button>
        </div>
      </div>

      {/* Locked 9:16 Spotify Wrapped 2026 Story Player */}
      {activeSlide && (
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setIsHolding(false)}
          className="relative mx-auto flex aspect-[9/16] w-full max-w-[400px] select-none flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.10] bg-[#161618] p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.65)] cursor-pointer"
        >
          {/* Edge-Framing Chroma Waves (or Stadium Ring on slides 4 & 7) */}
          <ChromaShaderCanvas
            ref={shaderCanvasRef}
            provider={report.top_provider}
            framing={slideIdx === 3 || slideIdx === 6 ? "ring" : "edges"}
            paused={!isPlaying}
          />

          {/* Top Segmented Progress Bars */}
          <div className="relative z-10 space-y-3">
            <div className="flex gap-1.5">
              {slides.map((s, i) => {
                const isPast = i < slideIdx;
                const isCurrent = i === slideIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${i + 1}: ${s.title}`}
                    onClick={() => setSlideIdx(i)}
                    className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    {isPast && <span className="absolute inset-0 bg-white" />}
                    {isCurrent && (
                      <motion.span
                        key={`${s.id}-${isPlaying}`}
                        initial={{ width: "0%" }}
                        animate={{ width: isPlaying ? "100%" : "45%" }}
                        transition={{
                          duration: isPlaying ? SLIDE_DURATION_MS / 1000 : 0.2,
                          ease: "linear",
                        }}
                        className="absolute inset-y-0 left-0 bg-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-white/80">
              <span>{activeSlide.title}</span>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setAutoPlay((p) => !p);
                }}
                aria-label={autoPlay ? "Pause story" : "Play story"}
                className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm hover:bg-black/60"
              >
                {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isHolding ? "Paused" : autoPlay ? "Live" : "Paused"}</span>
              </button>
            </div>
          </div>

          {/* Centered Spotify Wrapped 2026 Choreographed Reveal */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="relative z-10 my-auto space-y-4 py-8 text-center"
            >
              {/* Beat 1 (t = 0s): Setup Line */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="text-sm font-medium text-zinc-300 leading-snug"
              >
                {activeSlide.setupLine || "Here is what your year looked like"}
              </motion.p>

              {/* Beat 2 (t = 0.42s): Hard Centered Stat Reveal */}
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: 0.42, ...springFluid }}
                className="text-[clamp(2rem,8vw,2.9rem)] font-bold tracking-[-0.035em] leading-[1.03] tabular-nums text-white"
              >
                {/^\d/.test(activeSlide.stat) ? (
                  <KineticStat value={activeSlide.stat} />
                ) : (
                  <KineticHeadline text={activeSlide.stat} />
                )}
              </motion.div>

              {/* Beat 3 (t = 0.82s): Punchline & Detail */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.82, duration: 0.35 }}
                className="mx-auto max-w-[30ch] text-sm text-zinc-300 leading-relaxed"
              >
                {activeSlide.subtitle}
              </motion.p>

              {activeSlide.detail && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.05, duration: 0.3 }}
                  className="pt-1 font-mono text-xs text-indigo-300"
                >
                  {activeSlide.detail}
                </motion.p>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Spotify-Style Centered White Share Pill at Bottom */}
          <div className="relative z-10 flex flex-col items-center gap-3 pt-2">
            <motion.button
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                void handleShareStory();
              }}
              disabled={sharing}
              whileTap={{ scale: 0.97 }}
              transition={springSnappy}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0D0F] shadow-sm hover:bg-zinc-200 disabled:opacity-60 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              {sharing ? "Preparing PNG..." : "Share this story"}
            </motion.button>

            <div className="flex w-full items-center justify-between text-[11px] font-mono text-white/60">
              <span>
                {slideIdx + 1} / {slides.length}
              </span>
              <span>aiwrapped2026.vercel.app</span>
            </div>
          </div>
        </div>
      )}

      {/* Below-the-Fold 12-Month Receipt, Purposes & Rhythm (Impeccable Single-Layer Surfaces) */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Your 2026 receipt</h3>
            <Receipt className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-3.5 text-xs">
            <div>
              <span className="text-zinc-500">First chat</span>
              <p className="mt-1 font-mono font-semibold text-white">
                {report.first_seen_label || "2026"}
              </p>
            </div>
            <div>
              <span className="text-zinc-500">Peak month</span>
              <p className="mt-1 font-mono font-semibold text-emerald-400">
                {report.peak_month || "October"}
              </p>
            </div>
          </div>
          <MonthlyReceiptBars counts={monthlyCounts} />
        </div>

        {report.top_purposes && report.top_purposes.length > 0 && (
          <div className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white">What you used AI for</h3>
            <div className="divide-y divide-white/[0.08]">
              {report.top_purposes.map((p, idx) => (
                <div key={p.label} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-zinc-500">{idx + 1}</span>
                      <span className="font-medium text-white">{p.label}</span>
                    </div>
                    <span className="font-mono tabular-nums text-zinc-400">{p.pct}%</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${p.pct}%` }}
                      transition={{ ...springFluid, delay: idx * 0.08 }}
                      className="h-full rounded-full bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6 flex flex-col justify-between gap-5">
          <h3 className="text-sm font-semibold text-white">Your AI rhythm</h3>
          <div className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock className="h-3.5 w-3.5 text-indigo-400" />
                Peak window
              </div>
              <p className="mt-2 text-base font-semibold text-white">
                {report.peak_window ?? "9:00 PM"}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Flame className="h-3.5 w-3.5 text-rose-400" />
                Longest streak
              </div>
              <p className="mt-2 font-mono text-base font-semibold tabular-nums text-white">
                {report.longest_streak_days ?? 14} days
              </p>
            </div>
          </div>
          <p className="text-xs text-zinc-400">{report.tier_note}</p>
        </div>
      </div>

      {report.provider_breakdown.length > 0 && (
        <div className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6">
          <h3 className="text-sm font-semibold text-white">Your top AIs</h3>
          <div className="mt-4 divide-y divide-white/[0.08]">
            {report.provider_breakdown.map((item, idx) => (
              <div key={`${item.provider}-${idx}`} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-zinc-500 w-4">{idx + 1}</span>
                    <span className="font-semibold text-white">{item.account_label}</span>
                    <span className="font-mono text-[11px] uppercase text-zinc-500">
                      {item.display_name} · {item.tier}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-zinc-300">
                    {item.prompts_count > 0 ? `${item.prompts_count} (${item.share_pct}%)` : `${item.share_pct}%`}
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, item.share_pct)}%` }}
                    transition={springFluid}
                    className="h-full rounded-full bg-white"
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
