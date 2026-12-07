"use client";

import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2,
  Check,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
  Pause,
  Play,
  Receipt,
  ArrowDown,
  ArrowLeft,
  Volume2,
  VolumeX,
  LayoutGrid,
  X,
  Trophy,
  Palette,
} from "lucide-react";
import type { WrappedReportPayload } from "@/lib/types";
import { springFluid, springSnappy } from "@/lib/motion";
import { wrappedAudio } from "@/lib/wrapped-audio";
import { buildFriendChallengeUrl } from "@/lib/invite-challenge";
import {
  renderActiveSlidePngBlob,
  STORY_THEMES,
  type StoryThemeId,
} from "@/lib/share-slide-renderer";
import { ChromaShaderCanvas, type ChromaFraming } from "./chroma-shader-canvas";
import { AIReceiptCard } from "./ai-receipt-card";
import {
  AITimelineChart,
  CategoryCountSlide,
  CategorySpotlightSlide,
  ChromaTitle2026,
  EscalatingCounterSlide,
  KineticChars,
  KineticStat,
  RankedListSlide,
  RelationshipStatusSlide,
  SeasonalErasSlide,
  SummaryPosterSlide,
  ThinkingAgeSlide,
  TradingCardPackSlide,
} from "./wrapped-motion-layers";
import {
  AITwinGlobeSlide,
  AllCategoriesCardSlide,
  FirstChatZoomSlide,
  GlobalRankSlide,
  GlobePulseSlide,
  ReceiptCardSlide,
  ThinkingPlaceSlide,
  ThrowbacksSlide,
  TimelineCardSlide,
  WrappedPartySlide,
} from "./wrapped-extra-slides";
import { CategoryVault } from "./category-vault";
import { CreatorCredits } from "./creator-credits";

interface WrappedDeckProps {
  report: WrappedReportPayload | null;
  loading: boolean;
  onGenerate: () => void;
  onPreviewDemo?: () => void;
  onBackToImport?: () => void;
  hasAccounts: boolean;
}

const SLIDE_DURATION_MS = 7500;

export function WrappedDeck({
  report,
  loading,
  onGenerate,
  onPreviewDemo,
  onBackToImport,
  hasAccounts,
}: WrappedDeckProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [hubOpen, setHubOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [viewedSlides, setViewedSlides] = useState<Set<string>>(() => new Set(["intro_2026"]));
  const [isMelting, setIsMelting] = useState(false);
  const [posterTheme, setPosterTheme] = useState(0);
  const [storyTheme, setStoryTheme] = useState<StoryThemeId>("auto");
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdStartRef = useRef<number>(0);
  const pointerStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wheelLockRef = useRef<number>(0);

  const slides = report?.slides ?? [];
  const activeKind = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))]?.kind;
  const interactiveLocked =
    activeKind === "trading_cards" ||
    activeKind === "wrapped_party" ||
    activeKind === "summary_poster" ||
    activeKind === "all_categories" ||
    activeKind === "ai_receipt";
  const isPlaying = autoPlay && !isHolding && !hubOpen && !interactiveLocked;

  // Lock outer document scroll strictly on mobile viewports while Story Player is open
  useEffect(() => {
    if (!report || typeof window === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    const syncLock = () => {
      if (window.innerWidth < 1024) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = prevOverflow;
      }
    };
    syncLock();
    window.addEventListener("resize", syncLock);
    return () => {
      window.removeEventListener("resize", syncLock);
      document.body.style.overflow = prevOverflow;
    };
  }, [report]);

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
    if (!report || !soundOn) return;
    wrappedAudio.start();
    const wake = () => wrappedAudio.ensureResumed();
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [report, soundOn]);

  useEffect(() => {
    return () => {
      wrappedAudio.stop();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const timer = setTimeout(() => {
      setDirection(1);
      setSlideIdx((prev) => Math.min(prev + 1, slides.length - 1));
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
    setSlideIdx(Math.max(0, Math.min(nextIdx, slides.length - 1)));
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

  function handleReplayFromStart() {
    setHubOpen(false);
    setAutoPlay(true);
    setDirection(-1);
    setSlideIdx(0);
    if (soundOn) wrappedAudio.chime();
  }

  async function handleShareStory() {
    if (!report || !activeSlide) return;
    setSharing(true);

    const shareUrl =
      activeSlide.kind === "wrapped_party"
        ? buildFriendChallengeUrl(report)
        : "https://aiwrapped2026.vercel.app";
    const slideName = activeSlide.title.replace(/^\d+\s*·\s*/, "");
    const shareText =
      activeSlide.kind === "wrapped_party"
        ? `Compare your 2026 AI-Wrapped with mine & create yours: ${shareUrl}`
        : `My 2026 AI-Wrapped (${slideName})! Make yours at ${shareUrl}`;

    try {
      const blob = await renderActiveSlidePngBlob({
        report,
        slide: activeSlide,
        shaderCanvas: shaderCanvasRef.current,
        themeId: storyTheme,
        framing,
        activeCardIdx,
        posterTheme,
      });

      if (!blob) return;

      const fileName = `ai-wrapped-2026-${activeSlide.id}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[]; url?: string; text?: string; title?: string }) => boolean;
      };

      // Copy direct link so Instagram Story link stickers paste in 1 tap
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(shareUrl).catch(() => undefined);
      }

      if (
        typeof nav.share === "function" &&
        nav.canShare?.({ files: [file], url: shareUrl, text: shareText })
      ) {
        await nav.share({
          title: `My 2026 AI-Wrapped: ${slideName}`,
          text: shareText,
          url: shareUrl,
          files: [file],
        });
        setShareToast("Shared slide image · Link copied");
      } else if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: `My 2026 AI-Wrapped: ${slideName}`,
          files: [file],
        });
        setShareToast("Shared slide image · Link copied for Story sticker");
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = fileName;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setShareToast("Saved image · Website link copied");
      }
      setTimeout(() => setShareToast(null), 3500);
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
    // Vertical swipe gesture (Spotify Wrapped style)
    if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) {
        goToSlide(slideIdx + 1, 1);
      } else {
        goToSlide(slideIdx - 1, -1);
      }
      return;
    }

    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, [data-interactive="true"]')) return;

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
      : activeSlide?.kind === "thinking_place" ||
        activeSlide?.kind === "summary_poster" ||
        activeSlide?.kind === "ai_receipt"
      ? "ring"
      : activeSlide?.kind === "globe_pulse" ||
        activeSlide?.kind === "global_rank" ||
        activeSlide?.kind === "category_count" ||
        activeSlide?.kind === "thinking_age" ||
        activeSlide?.kind === "relationship_status" ||
        activeSlide?.kind === "wrapped_party"
      ? "sonar"
      : "edges";

  const activeThemeObj = STORY_THEMES.find((t) => t.id === storyTheme) ?? STORY_THEMES[0];
  const monthlyCounts = report.monthly_activity ?? [2, 3, 4, 3, 5, 4, 6, 5, 7, 9, 8, 6];

  function cycleTheme() {
    const idx = STORY_THEMES.findIndex((t) => t.id === storyTheme);
    setStoryTheme(STORY_THEMES[(idx + 1) % STORY_THEMES.length].id);
  }

  return (
    <div className="space-y-8">
      {/* Desktop-only Action Bar (Mobile lives 100% inside the full-screen Story card) */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.025em] text-white">
            {report.headline}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Background stays alive while each slide waits for you to tap Next or swipe up.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 5-Theme Selector for Story & Share Card */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#141418]/90 px-2.5 py-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 mr-0.5">
              Theme
            </span>
            {STORY_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                aria-label={`Select ${t.label} theme`}
                onClick={() => setStoryTheme(t.id)}
                style={{ backgroundImage: t.swatch }}
                className={`h-4 w-4 rounded-full transition-transform ${
                  storyTheme === t.id
                    ? "scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#141418]"
                    : "opacity-65 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          {onBackToImport && (
            <motion.button
              type="button"
              onClick={onBackToImport}
              whileTap={{ scale: 0.98 }}
              transition={springSnappy}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.16] bg-[#141418]/90 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.14] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit · Add AI
            </motion.button>
          )}

          <motion.button
            type="button"
            onClick={handleReplayFromStart}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-[#141418]/90 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.12] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Replay
          </motion.button>
        </div>
      </div>

      {shareToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] rounded-full border border-emerald-400/35 bg-[#0D0D0F]/95 px-4 py-2 text-xs font-medium text-emerald-200 shadow-xl backdrop-blur-md">
          {shareToast}
        </div>
      )}

      {/* Desktop 2-Column Split (Sticky 9:16 Story Left + Analytics Right) / Mobile 100dvh Full-Screen Lock */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-24 min-w-0 w-full">
          {/* Immersive Full-Viewport on Mobile (< lg) / Locked 9:16 Frame on Desktop (lg+) */}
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
              style={{ touchAction: "pan-y pinch-zoom" }}
              className="fixed inset-0 z-[70] flex h-[100dvh] w-full max-w-full select-none flex-col justify-between overflow-x-clip overflow-y-hidden bg-[#141418] px-5 pt-4 pb-6 text-white lg:static lg:z-auto lg:mx-auto lg:h-auto lg:aspect-[9/16] lg:max-w-[420px] lg:rounded-[28px] lg:border lg:border-white/[0.12] lg:p-6 lg:shadow-[0_32px_90px_rgba(0,0,0,0.65)] cursor-pointer focus:outline-none"
            >
              {/* Custom Story Theme Tint Overlay */}
              {storyTheme !== "auto" && (
                <div
                  aria-hidden="true"
                  style={{
                    background: `radial-gradient(circle at 25% 20%, ${activeThemeObj.gradA}, transparent 62%), radial-gradient(circle at 80% 80%, ${activeThemeObj.gradB}, transparent 65%)`,
                  }}
                  className="pointer-events-none absolute inset-0 z-[1] opacity-85 transition-opacity duration-300"
                />
              )}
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

          {/* WebGL Sonar / Edge-Chroma / Stadium-Ring Canvas stays alive while reading */}
          <ChromaShaderCanvas
            ref={shaderCanvasRef}
            provider={report.top_provider}
            framing={framing}
            paused={isHolding}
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
              <div className="flex items-center gap-1.5 min-w-0">
                {onBackToImport && (
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onBackToImport();
                    }}
                    aria-label="Exit story to Add AI"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm hover:bg-black/75 transition-colors"
                  >
                    <X className="h-3 w-3" />
                    <span>Exit</span>
                  </button>
                )}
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
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    cycleTheme();
                  }}
                  aria-label={`Cycle story color theme (${activeThemeObj.label})`}
                  title={`Theme: ${activeThemeObj.label}`}
                  className="lg:hidden inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/65 transition-colors"
                >
                  <Palette className="h-3 w-3" />
                </button>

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
                  <span>{isHolding ? "Paused" : autoPlay ? "Live" : "Manual"}</span>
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

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHubOpen(false);
                    setArchiveOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Explore Full Archive
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHubOpen(false);
                    goToSlide(0, -1);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>
            </div>
          )}

          {/* On-Demand Full 15-Category Archive Sheet (kept out of linear 9:16 story flow) */}
          {archiveOpen && (
            <div
              onClick={(ev) => ev.stopPropagation()}
              onPointerDown={(ev) => ev.stopPropagation()}
              onPointerUp={(ev) => ev.stopPropagation()}
              className="absolute inset-0 z-30 flex flex-col justify-between bg-[#0D0D0F]/96 p-5 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300">
                    Deep Dive
                  </p>
                  <h4 className="text-sm font-bold text-white">Full 2026 Archive</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setArchiveOpen(false)}
                  aria-label="Close full archive"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="my-3 flex-1 overflow-y-auto">
                <AllCategoriesCardSlide categories={report.life_categories} />
              </div>

              <button
                type="button"
                onClick={() => setArchiveOpen(false)}
                className="w-full rounded-full bg-white py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200"
              >
                Back to Wrapped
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
                <div className="space-y-3 text-center">
                  <EscalatingCounterSlide
                    target={activeSlide.counterTarget ?? report.total_prompts ?? 0}
                    unit={activeSlide.counterUnit ?? "questions & messages"}
                    subtitle={activeSlide.subtitle}
                    detail={activeSlide.detail}
                  />
                  {onBackToImport && (
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onBackToImport();
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-[10px] text-zinc-300 hover:border-white/35 hover:text-white transition-colors"
                    >
                      Edit count
                    </button>
                  )}
                </div>
              ) : activeSlide.kind === "global_rank" ? (
                <GlobalRankSlide
                  percentile={activeSlide.stat}
                  score={report.global_rank?.score ?? 89}
                  topCategoryRank={
                    activeSlide.detail || report.global_rank?.top_category_rank || ""
                  }
                  badge={activeSlide.statusBadge}
                  totalMessages={report.total_prompts}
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
                  time={activeSlide.detail || report.peak_window || "Active year-round"}
                  vibe={activeSlide.subtitle}
                />
              ) : activeSlide.kind === "throwbacks" ? (
                <ThrowbacksSlide
                  memories={activeSlide.pills || report.throwback_memories}
                  sideQuest={report.abandoned_project}
                />
              ) : activeSlide.kind === "trading_cards" ? (
                <TradingCardPackSlide
                  report={report}
                  onInteract={() => setAutoPlay(false)}
                  onCardChange={setActiveCardIdx}
                />
              ) : activeSlide.kind === "ai_timeline" ? (
                <TimelineCardSlide
                  report={report}
                  onOpenArchive={() => setArchiveOpen(true)}
                />
              ) : activeSlide.kind === "all_categories" ? (
                <AllCategoriesCardSlide categories={report.life_categories} />
              ) : activeSlide.kind === "ai_receipt" ? (
                <ReceiptCardSlide report={report} />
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
                <WrappedPartySlide
                  report={report}
                  shaderCanvas={shaderCanvasRef.current}
                  storyTheme={storyTheme}
                  onOpenArchive={() => setArchiveOpen(true)}
                />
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

          {activeSlide.kind === "wrapped_party" && (
            <p className="relative z-10 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300">
              That&apos;s your 2026 AI-Wrapped
            </p>
          )}

          {/* Bottom Bar: Left Next ↓ Pill + Center Spotify-style PNG Share Pill + Slide Count */}
          <div className="relative z-10 space-y-2 pt-2">
            <div className="flex items-center justify-between gap-2">
              <motion.button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (activeSlide.kind === "wrapped_party") {
                    handleReplayFromStart();
                  } else {
                    goToSlide(slideIdx + 1, 1);
                  }
                }}
                whileTap={{ scale: 0.94 }}
                transition={springSnappy}
                aria-label={activeSlide.kind === "wrapped_party" ? "Replay story" : "Next slide"}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-black/80 transition-colors"
              >
                <span>{activeSlide.kind === "wrapped_party" ? "Replay" : "Next"}</span>
                {activeSlide.kind === "wrapped_party" ? <RefreshCw className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
              </motion.button>

              {activeSlide.kind === "wrapped_party" && onBackToImport && (
                <button
                  type="button"
                  onClick={(ev) => { ev.stopPropagation(); onBackToImport(); }}
                  className="rounded-full border border-white/15 bg-black/65 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md"
                >
                  Exit
                </button>
              )}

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
                {sharing ? "Saving image..." : "Share this slide"}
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
        </div>

        {/* Right Side Analytics Dashboard on Desktop ONLY (mobile keeps everything inside the cards) */}
        <div
          className="hidden lg:block lg:col-span-7 min-w-0 w-full space-y-5"
        >
          {/* Uniform 4-Card KPI Strip (Global Rank + Score + Messages + Peak/Streak) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="rounded-[20px] border border-white/[0.11] bg-[#141418]/92 p-4 backdrop-blur-xl space-y-1">
              <div className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                <Trophy className="h-3 w-3" />
                Global Rank
              </div>
              <p className="text-xl font-black tracking-tight text-white">
                {report.global_rank?.percentile || "Top 3.8%"}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {report.global_rank?.top_category_rank || report.archetype}
              </p>
            </div>

            <div className="rounded-[20px] border border-white/[0.11] bg-[#141418]/92 p-4 backdrop-blur-xl space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                AI Mastery Score
              </span>
              <p className="font-mono text-xl font-black text-white tabular-nums">
                {report.global_rank?.score ?? 88}
                <span className="text-xs text-zinc-500">/100</span>
              </p>
              <p className="text-[11px] text-zinc-400 truncate">{report.archetype}</p>
            </div>

            <div className="rounded-[20px] border border-white/[0.11] bg-[#141418]/92 p-4 backdrop-blur-xl space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Messages Sent
              </span>
              <p className="font-mono text-xl font-black text-white tabular-nums">
                {report.total_prompts.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                ~{report.hours_saved} hrs saved
              </p>
            </div>

            <div className="rounded-[20px] border border-white/[0.11] bg-[#141418]/92 p-4 backdrop-blur-xl space-y-1">
              <div className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                {report.peak_window ? (
                  <Clock className="h-3 w-3 text-indigo-400" />
                ) : (
                  <Flame className="h-3 w-3 text-rose-400" />
                )}
                {report.peak_window ? "Verified Rhythm" : "Active Streak"}
              </div>
              <p className="text-base font-bold text-white truncate">
                {report.peak_window || `${report.longest_streak_days ?? 14} days`}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {report.tier_note}
              </p>
            </div>
          </div>

          {/* Balanced 2-Column Core Analytics: (Timeline + Remember When) vs (Receipt + Top AIs) */}
          <div className="grid gap-5 md:grid-cols-2 md:items-start">
            <div className="space-y-5">
              <div className="rounded-[24px] border border-white/[0.11] bg-[#141418]/92 backdrop-blur-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">2026 AI Timeline</h3>
                  <Receipt className="h-4 w-4 text-zinc-400" />
                </div>
                <div className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-3 text-xs">
                  <div>
                    <span className="text-zinc-500">First focus</span>
                    <p className="mt-1 font-mono font-semibold text-white truncate">
                      {report.first_seen_label || "2026"}
                    </p>
                  </div>
                  <div>
                    <span className="text-zinc-500">Peak month</span>
                    <p className="mt-1 font-mono font-semibold text-emerald-400">
                      {report.peak_month || "Full Year"}
                    </p>
                  </div>
                </div>
                <AITimelineChart counts={monthlyCounts} peakMonth={report.peak_month} />
              </div>

              {report.throwback_memories && report.throwback_memories.length > 0 && (
                <div className="rounded-[24px] border border-white/[0.11] bg-[#141418]/92 backdrop-blur-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Remember when...</h3>
                  <div className="space-y-2">
                    {report.throwback_memories.slice(0, 3).map((mem, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5 text-xs text-zinc-200 leading-relaxed"
                      >
                        &ldquo;{mem}&rdquo;
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div className="rounded-[24px] border border-white/[0.11] bg-[#141418]/92 backdrop-blur-xl p-5 space-y-4">
                <h3 className="text-sm font-semibold text-white">Your 2026 AI Receipt</h3>
                <AIReceiptCard report={report} />
              </div>

              {report.provider_breakdown.length > 0 && (
                <div className="rounded-[24px] border border-white/[0.11] bg-[#141418]/92 backdrop-blur-xl p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-white">Your top AIs (weighted)</h3>
                  <div className="divide-y divide-white/[0.08]">
                    {report.provider_breakdown.map((item, idx) => (
                      <div key={`${item.provider}-${idx}`} className="py-3 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-zinc-500 w-4 shrink-0">{idx + 1}</span>
                            <span className="font-semibold text-white truncate">
                              {item.display_name}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-zinc-300 shrink-0">
                            {item.prompts_count > 0
                              ? `${item.prompts_count} msgs (${item.share_pct}%)`
                              : `${item.share_pct}%`}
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
          </div>
        </div>
      </div>

      {/* Full-Year Life Categories & Credits strictly for Desktop Viewports below Split Grid */}
      {report.life_categories && report.life_categories.length > 0 && (
        <div className="hidden lg:block">
          <CategoryVault
            categories={report.life_categories}
            seasonalEras={report.seasonal_eras}
          />
        </div>
      )}

      <div className="hidden lg:block">
        <CreatorCredits />
      </div>
    </div>
  );
}
