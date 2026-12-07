"use client";

import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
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
  ArrowDown,
  Volume2,
  VolumeX,
  LayoutGrid,
  X,
} from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";
import { wrappedAudio } from "@/lib/wrapped-audio";
import { ChromaShaderCanvas, type ChromaFraming } from "./chroma-shader-canvas";
import {
  CategoryCountSlide,
  CategorySpotlightSlide,
  ChromaTitle2026,
  EscalatingCounterSlide,
  KineticChars,
  KineticStat,
  MonthlyReceiptBars,
  RankedListSlide,
  RelationshipStatusSlide,
  SeasonalErasSlide,
  SummaryPosterSlide,
  ThinkingAgeSlide,
  TradingCardPackSlide,
} from "./wrapped-motion-layers";
import {
  AITwinGlobeSlide,
  FirstChatZoomSlide,
  GlobePulseSlide,
  ThinkingPlaceSlide,
  WrappedPartySlide,
} from "./wrapped-extra-slides";
import { CategoryVault } from "./category-vault";

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  onPreviewDemo?: () => void;
  hasAccounts: boolean;
}

const SLIDE_DURATION_MS = 7500;

async function captureStoryPngBlob(
  report: WrappedReportPayload,
  shaderCanvas: HTMLCanvasElement | null,
  themeIdx = 0
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = themeIdx === 2 ? "#111114" : "#141416";
  ctx.fillRect(0, 0, 1080, 1920);

  if (shaderCanvas && shaderCanvas.width > 0 && shaderCanvas.height > 0) {
    try {
      ctx.drawImage(shaderCanvas, 0, 0, 1080, 1920);
    } catch {
      // Fall back to radial gradient below
    }
  } else {
    const grad = ctx.createRadialGradient(280, 380, 40, 540, 760, 880);
    grad.addColorStop(0, "rgba(99, 102, 241, 0.55)");
    grad.addColorStop(0.5, "rgba(16, 185, 129, 0.25)");
    grad.addColorStop(1, "rgba(20, 20, 22, 0.95)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);
  }

  const scrim = ctx.createRadialGradient(540, 960, 120, 540, 960, 1100);
  scrim.addColorStop(
    0,
    themeIdx === 1 ? "rgba(30, 27, 75, 0.42)" : "rgba(10, 10, 12, 0.45)"
  );
  scrim.addColorStop(1, "rgba(10, 10, 12, 0.88)");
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

  // Archetype + Deterministic Relationship Status
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 72px sans-serif";
  ctx.fillText(report.archetype, 104, 260, 870);

  ctx.fillStyle = "#A5B4FC";
  ctx.font = "600 32px sans-serif";
  ctx.fillText(
    `${report.relationship_status?.title || report.club_name || "2026 AIwrapped"}`,
    104,
    320,
    870
  );

  // KPI cards
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(104, 390, 415, 200);
  ctx.fillRect(560, 390, 415, 200);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 24px monospace";
  ctx.fillText("TOP AI", 138, 448);
  ctx.fillText("THINKING AGE", 594, 448);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 44px sans-serif";
  ctx.fillText(report.top_provider, 138, 520, 350);
  ctx.fillText(`${report.thinking_age?.age ?? 26} yrs`, 594, 520, 350);

  // Top 5 Life Categories ranked list
  const topCategories = report.life_categories ?? [];
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 26px monospace";
  ctx.fillText(
    topCategories.length > 0 ? "YOUR TOP 5 CATEGORIES" : "YOUR TOP AI SERVICES",
    104,
    700
  );

  if (topCategories.length > 0) {
    topCategories.slice(0, 5).forEach((cat, idx) => {
      const y = 785 + idx * 124;
      ctx.fillStyle = cat.accent || "#A5B4FC";
      ctx.font = "700 40px monospace";
      ctx.fillText(`0${idx + 1}`, 104, y);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 40px sans-serif";
      ctx.fillText(cat.name, 190, y, 560);

      ctx.fillStyle = "#E4E4E7";
      ctx.font = "500 28px monospace";
      ctx.fillText(`${cat.share_pct}%`, 800, y);
    });
  } else {
    report.provider_breakdown.slice(0, 5).forEach((item, idx) => {
      const y = 785 + idx * 124;
      ctx.fillStyle = "#A5B4FC";
      ctx.font = "700 40px monospace";
      ctx.fillText(`0${idx + 1}`, 104, y);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 40px sans-serif";
      ctx.fillText(item.display_name, 190, y, 540);

      ctx.fillStyle = "#E4E4E7";
      ctx.font = "500 28px monospace";
      ctx.fillText(`${item.share_pct}%`, 800, y);
    });
  }

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(104, 1640, 872, 2);
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "500 26px monospace";
  ctx.fillText(
    `${report.total_prompts.toLocaleString()} messages  ·  Busiest: ${report.peak_month || "October"}`,
    104,
    1705
  );
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 30px monospace";
  ctx.fillText("aiwrapped2026.vercel.app", 104, 1765);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export function WrappedDeck({
  report,
  loading,
  onGenerate,
  onPreviewDemo,
  hasAccounts,
}: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isHolding, setIsHolding] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [viewedSlides, setViewedSlides] = useState<Set<string>>(() => new Set(["intro_2026"]));
  const [isMelting, setIsMelting] = useState(false);
  const [posterTheme, setPosterTheme] = useState(0);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdStartRef = useRef<number>(0);
  const pointerStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wheelLockRef = useRef<number>(0);

  const slides = report?.slides ?? [];
  const activeKind = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))]?.kind;
  const interactiveLocked =
    activeKind === "trading_cards" ||
    activeKind === "wrapped_party" ||
    activeKind === "summary_poster";
  const isPlaying = autoPlay && !isHolding && !hubOpen && !interactiveLocked;

  useEffect(() => {
    setSlideIdx(0);
    setDirection(1);
    setHubOpen(false);
    setViewedSlides(new Set(["intro_2026"]));
  }, [report?.headline]);

  useEffect(() => {
    const active = slides[slideIdx];
    if (active) {
      setViewedSlides((prev) => {
        if (prev.has(active.id)) return prev;
        const next = new Set(prev);
        next.add(active.id);
        return next;
      });
    }
  }, [slideIdx, slides]);

  useEffect(() => {
    return () => {
      wrappedAudio.stop();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const timer = setTimeout(() => {
      setDirection(1);
      setSlideIdx((prev) => (prev + 1) % slides.length);
      if (soundOn) wrappedAudio.chime();
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [slideIdx, isPlaying, slides.length, soundOn]);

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
            : "Paste a reply from any AI first, or preview a demo story."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {hasAccounts ? (
            <motion.button
              type="button"
              onClick={onGenerate}
              whileTap={{ scale: 0.98 }}
              transition={springSnappy}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              Play AIwrapped
            </motion.button>
          ) : (
            onPreviewDemo && (
              <motion.button
                type="button"
                onClick={onPreviewDemo}
                whileTap={{ scale: 0.98 }}
                transition={springSnappy}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Preview demo story
              </motion.button>
            )
          )}
        </div>
      </div>
    );
  }

  const activeSlide = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];

  function goToSlide(nextIdx: number, dir = 1) {
    if (slides.length <= 1) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      setIsMelting(true);
      setTimeout(() => setIsMelting(false), 190);
    }
    if (soundOn) wrappedAudio.chime();
    setDirection(dir);
    setSlideIdx((nextIdx + slides.length) % slides.length);
  }

  function toggleSound() {
    if (soundOn) {
      wrappedAudio.stop();
      setSoundOn(false);
    } else {
      wrappedAudio.start();
      setSoundOn(true);
    }
  }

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
      const blob = await captureStoryPngBlob(report, shaderCanvasRef.current, posterTheme);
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

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    holdStartRef.current = Date.now();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    setIsHolding(true);
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    const elapsed = Date.now() - holdStartRef.current;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    setIsHolding(false);

    if (slides.length <= 1) return;
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;

    // Vertical swipe gesture (Spotify Wrapped style)
    if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) {
        goToSlide(slideIdx + 1, 1);
      } else {
        goToSlide(slideIdx - 1, -1);
      }
      return;
    }

    // Quick tap (< 240ms) navigates left 30% -> prev, right 70% -> next
    if (elapsed < 240 && Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX < 0.3) {
        goToSlide(slideIdx - 1, -1);
      } else {
        goToSlide(slideIdx + 1, 1);
      }
    }
  }

  function handleWheel(e: WheelEvent<HTMLDivElement>) {
    if (Math.abs(e.deltaY) < 28 || slides.length <= 1) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 480) return;
    wheelLockRef.current = now;
    if (e.deltaY > 0) {
      goToSlide(slideIdx + 1, 1);
    } else {
      goToSlide(slideIdx - 1, -1);
    }
  }

  const framing: ChromaFraming =
    activeSlide?.kind === "title_2026"
      ? "aura"
      : activeSlide?.kind === "seasonal_eras"
      ? "warp"
      : activeSlide?.kind === "thinking_place" || activeSlide?.kind === "summary_poster"
      ? "ring"
      : activeSlide?.kind === "globe_pulse" ||
        activeSlide?.kind === "category_count" ||
        activeSlide?.kind === "thinking_age" ||
        activeSlide?.kind === "relationship_status" ||
        activeSlide?.kind === "wrapped_party"
      ? "sonar"
      : "edges";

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
            Swipe up, tap Next, or press and hold to pause.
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
          tabIndex={0}
          onKeyDown={(ev) => {
            if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
              ev.preventDefault();
              goToSlide(slideIdx + 1, 1);
            } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
              ev.preventDefault();
              goToSlide(slideIdx - 1, -1);
            }
          }}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setIsHolding(false)}
          onWheel={handleWheel}
          style={{ touchAction: "pan-x" }}
          className="relative mx-auto flex aspect-[9/16] w-full max-w-[400px] select-none flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.10] bg-[#161618] p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.65)] cursor-pointer focus:outline-none"
        >
          {/* SVG Liquid Melt Transition Filter */}
          <svg aria-hidden="true" className="absolute h-0 w-0">
            <defs>
              <filter id="ae-liquid-melt">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018"
                  numOctaves="2"
                  result="noise"
                />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" />
              </filter>
            </defs>
          </svg>

          {/* WebGL Sonar / Edge-Chroma / Stadium-Ring Canvas */}
          <ChromaShaderCanvas
            ref={shaderCanvasRef}
            provider={report.top_provider}
            framing={framing}
            paused={!isPlaying}
          />

          {/* Pre-rendered Seamless Motion Loop layered on Opening "2026" Slide */}
          {activeSlide.kind === "title_2026" && (
            <video
              src="/animations/ae-wrapped-loop.mp4"
              autoPlay
              muted
              loop
              playsInline
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 mix-blend-screen"
            />
          )}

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
                    onClick={() => goToSlide(i, i >= slideIdx ? 1 : -1)}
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

            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-white/80">
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setHubOpen((v) => !v);
                }}
                aria-label="Open Revisit your Wrapped chapters"
                className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm hover:bg-black/65 transition-colors truncate"
              >
                <LayoutGrid className="h-3 w-3 shrink-0" />
                <span className="truncate">{activeSlide.title}</span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    toggleSound();
                  }}
                  aria-label={soundOn ? "Mute ambient audio" : "Play ambient audio"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/65 transition-colors"
                >
                  {soundOn ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                </button>

                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setAutoPlay((p) => !p);
                  }}
                  aria-label={autoPlay ? "Pause story" : "Play story"}
                  className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm hover:bg-black/65"
                >
                  {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  <span>{isHolding ? "Paused" : autoPlay ? "Live" : "Paused"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* "Revisit your Wrapped" Chapter Hub Overlay (contact_sheet_1 frame 1) */}
          {hubOpen && (
            <div
              onClick={(ev) => ev.stopPropagation()}
              onPointerDown={(ev) => ev.stopPropagation()}
              onPointerUp={(ev) => ev.stopPropagation()}
              className="absolute inset-0 z-30 flex flex-col justify-between bg-[#0D0D0F]/95 p-5 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                    Revisit your Wrapped
                  </p>
                  <h4 className="text-sm font-bold text-white">All {slides.length} Chapters</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setHubOpen(false)}
                  aria-label="Close chapters"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="my-3 grid grid-cols-2 gap-2 overflow-y-auto pr-1">
                {slides.map((s, idx) => {
                  const isViewed = viewedSlides.has(s.id);
                  const isCurrent = idx === slideIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setHubOpen(false);
                        goToSlide(idx, idx >= slideIdx ? 1 : -1);
                      }}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                        isCurrent
                          ? "border-white/50 bg-white/[0.12]"
                          : "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]"
                      }`}
                    >
                      <span className="text-[11px] font-semibold text-white line-clamp-1">
                        {s.title}
                      </span>
                      <span className="mt-1 inline-flex items-center gap-1 font-mono text-[9px] text-emerald-300">
                        {isViewed && <Check className="h-2.5 w-2.5" />}
                        {isViewed ? "Viewed" : "Unopened"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setHubOpen(false);
                  goToSlide(0, -1);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replay from start
              </button>
            </div>
          )}

          {/* Centered Spotify Wrapped 2026 Choreographed Slide Content (Hard Overflow Lock + Liquid Melt) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{
                opacity: 0,
                y: direction >= 0 ? 30 : -30,
                filter: "blur(5px)",
              }}
              animate={{
                opacity: 1,
                y: 0,
                filter: isMelting ? "url(#ae-liquid-melt)" : "blur(0px)",
              }}
              exit={{
                opacity: 0,
                y: direction >= 0 ? -30 : 30,
                filter: "url(#ae-liquid-melt)",
              }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 min-h-0 flex-1 overflow-hidden flex flex-col justify-center py-2"
            >
              {activeSlide.kind === "title_2026" ? (
                <ChromaTitle2026
                  setupLine={activeSlide.setupLine}
                  subtitle={activeSlide.subtitle}
                  detail={activeSlide.detail}
                />
              ) : activeSlide.kind === "globe_pulse" ? (
                <GlobePulseSlide userTurns={report.total_prompts} />
              ) : activeSlide.kind === "first_chat_zoom" ? (
                <FirstChatZoomSlide
                  firstTopic={activeSlide.stat}
                  firstCategory={activeSlide.subtitle}
                  peakMonth={activeSlide.detail || report.peak_month || "October"}
                />
              ) : activeSlide.kind === "escalating_counter" ? (
                <EscalatingCounterSlide
                  target={activeSlide.counterTarget ?? 1200}
                  unit={activeSlide.counterUnit ?? "questions & messages"}
                  subtitle={activeSlide.subtitle}
                  detail={activeSlide.detail}
                />
              ) : activeSlide.kind === "category_count" ? (
                <CategoryCountSlide
                  count={activeSlide.stat}
                  setupLine={activeSlide.setupLine}
                  subtitle={activeSlide.subtitle}
                  pills={activeSlide.pills}
                  detail={activeSlide.detail}
                />
              ) : activeSlide.kind === "ranked_list" ? (
                <RankedListSlide
                  heading={activeSlide.stat}
                  items={activeSlide.items}
                />
              ) : activeSlide.kind === "category_spotlight" ? (
                <CategorySpotlightSlide
                  setupLine={activeSlide.setupLine}
                  categoryName={activeSlide.stat}
                  highlights={activeSlide.pills}
                  detail={activeSlide.detail}
                  rankLabel={activeSlide.subtitle}
                />
              ) : activeSlide.kind === "seasonal_eras" ? (
                <SeasonalErasSlide
                  subtitle={activeSlide.subtitle}
                  eras={activeSlide.eras}
                />
              ) : activeSlide.kind === "relationship_status" ? (
                <RelationshipStatusSlide
                  statusTitle={activeSlide.stat}
                  badge={activeSlide.statusBadge}
                  caption={activeSlide.subtitle}
                  detail={activeSlide.detail}
                />
              ) : activeSlide.kind === "thinking_age" ? (
                <ThinkingAgeSlide
                  age={activeSlide.stat}
                  setupLine={activeSlide.setupLine}
                  caption={activeSlide.subtitle}
                  detail={activeSlide.detail}
                />
              ) : activeSlide.kind === "thinking_place" ? (
                <ThinkingPlaceSlide
                  place={activeSlide.stat}
                  time={activeSlide.detail || report.peak_window || "11:15 PM"}
                  vibe={activeSlide.subtitle}
                />
              ) : activeSlide.kind === "trading_cards" ? (
                <TradingCardPackSlide
                  report={report}
                  onInteract={() => setAutoPlay(false)}
                />
              ) : activeSlide.kind === "ai_twin" ? (
                <AITwinGlobeSlide
                  city={report.twin?.city || "Zurich"}
                  country={report.twin?.country || "Switzerland"}
                  trait={report.twin?.trait || "Curious multi-domain thinker"}
                  shared={activeSlide.pills || report.twin?.shared || []}
                />
              ) : activeSlide.kind === "summary_poster" ? (
                <SummaryPosterSlide
                  report={report}
                  themeIdx={posterTheme}
                  onThemeChange={(idx) => {
                    setAutoPlay(false);
                    setPosterTheme(idx);
                  }}
                />
              ) : activeSlide.kind === "wrapped_party" ? (
                <WrappedPartySlide report={report} />
              ) : (
                <div className="space-y-3 text-center py-2">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="text-sm font-medium text-zinc-300 leading-snug line-clamp-2"
                  >
                    {activeSlide.setupLine || "Your 2026 AI story"}
                  </motion.p>

                  <div className="font-bold tracking-[-0.035em] leading-[1.04] tabular-nums text-white">
                    {/^\d/.test(activeSlide.stat) ? (
                      <KineticStat
                        value={activeSlide.stat}
                        className="text-[clamp(2rem,8vw,2.75rem)]"
                      />
                    ) : (
                      <KineticChars text={activeSlide.stat} />
                    )}
                  </div>

                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.25 }}
                    className="mx-auto max-w-[28ch] text-sm text-zinc-300 leading-snug line-clamp-3"
                  >
                    {activeSlide.subtitle}
                  </motion.p>

                  {activeSlide.detail && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3, duration: 0.22 }}
                      className="pt-0.5 font-mono text-xs text-indigo-300 line-clamp-1"
                    >
                      {activeSlide.detail}
                    </motion.p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Bar: Left Next ↓ Pill + Center White Share Pill + Slide Count + Bottom Progress Line */}
          <div className="relative z-10 space-y-2 pt-2">
            <div className="flex items-center justify-between gap-2">
              <motion.button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  goToSlide(slideIdx + 1, 1);
                }}
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                aria-label="Next slide"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-black/65 transition-colors"
              >
                <span>Next</span>
                <ArrowDown className="h-3 w-3" />
              </motion.button>

              <motion.button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  void handleShareStory();
                }}
                disabled={sharing}
                whileTap={{ scale: 0.97 }}
                transition={springSnappy}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] shadow-sm hover:bg-zinc-200 disabled:opacity-60 transition-colors"
              >
                <Share2 className="h-3.5 w-3.5" />
                {sharing ? "Saving PNG..." : "Share this story"}
              </motion.button>

              <span className="min-w-[38px] text-right font-mono text-[11px] text-white/70">
                {slideIdx + 1}/{slides.length}
              </span>
            </div>

            <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                animate={{ width: `${Math.round(((slideIdx + 1) / Math.max(1, slides.length)) * 100)}%` }}
                transition={springFluid}
                className="h-full bg-white/80"
              />
            </div>
          </div>
        </div>
      )}

      {/* Full-Year Life Categories & 7-10 Highlights Showcase */}
      {report.life_categories && report.life_categories.length > 0 && (
        <CategoryVault
          categories={report.life_categories}
          seasonalEras={report.seasonal_eras}
        />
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
