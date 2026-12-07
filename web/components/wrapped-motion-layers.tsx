"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Lock,
  Heart,
  Sparkles,
  KeyRound,
  Play,
} from "lucide-react";
import { springFluid, springSnappy } from "@/lib/motion";
import { isMissingMonthTopic } from "@/lib/month-sanitizer";
import type { SeasonalEra, WrappedReportPayload, WrappedSlide } from "@/lib/types";
import { LottieVectorPlayer } from "./lottie-vector-player";

/**
 * Animates a numeric string (e.g. "95", "7.6", "14") from 0 to target on mount.
 */
export function KineticStat({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const match = value.match(/^([^\d-]*)([\d,.]+)(.*)$/);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!match) {
      setDisplay(value);
      return;
    }
    const prefix = match[1] ?? "";
    const rawNum = match[2].replace(/,/g, "");
    const target = Number(rawNum);
    const suffix = match[3] ?? "";
    const hasDecimal = rawNum.includes(".");
    const decimals = hasDecimal ? rawNum.split(".")[1]?.length ?? 1 : 0;

    if (!Number.isFinite(target) || target === 0) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    const duration = 900;
    const start = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;
      const formatted = hasDecimal
        ? current.toFixed(decimals)
        : Math.round(current).toLocaleString();
      setDisplay(`${prefix}${formatted}${suffix}`);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={className}>{display}</span>;
}

/**
 * Adaptive After Effects Range-Selector style letter-by-letter reveal.
 */
export function KineticChars({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  let charIndex = 0;
  const sizeClass =
    text.length <= 12
      ? "text-[clamp(1.9rem,8vw,2.75rem)]"
      : text.length <= 22
      ? "text-[clamp(1.5rem,6.2vw,2.1rem)]"
      : "text-[clamp(1.3rem,5.2vw,1.7rem)]";

  return (
    <span className={`block break-words ${sizeClass} ${className}`}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block max-w-full mr-[0.24em]">
          {word.split("").map((ch, cIdx) => {
            const delay = 0.05 + charIndex * 0.014;
            charIndex += 1;
            return (
              <motion.span
                key={`${wIdx}-${cIdx}`}
                initial={{ opacity: 0, y: "45%", scale: 0.9 }}
                animate={{ opacity: 1, y: "0%", scale: 1 }}
                transition={{ ...springFluid, delay: Math.min(delay, 0.4) }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/**
 * AE Tutorial HsRGiC1eVk8: Round emblem pops in, glides left, and 2026 + WRAPPED unmerge
 * through active SVG #ae-gooey-morph Gaussian Blur + Alpha Choke filter.
 */
export function ChromaTitle2026({
  setupLine,
  subtitle,
  detail,
}: {
  setupLine?: string;
  subtitle: string;
  detail?: string;
}) {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 680);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-4 text-center">
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <defs>
          <filter id="ae-gooey-morph">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -8"
              result="goo"
            />
          </filter>
        </defs>
      </svg>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300"
      >
        {setupLine || "Your full year with AI"}
      </motion.p>

      {/* Horizontal [Emblem] 2026WRAPPED Gooey Unmerge Lockup */}
      <div
        style={!settled ? { filter: "url(#ae-gooey-morph)" } : undefined}
        className="flex flex-wrap items-center justify-center gap-2 px-1 py-2 select-none"
      >
        <motion.div
          initial={{ scale: 0.4, x: 46, opacity: 0 }}
          animate={{ scale: 1, x: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, mass: 0.9 }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/50"
        >
          <LottieVectorPlayer src="/animations/sonar-pulse.json" className="h-9 w-9" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -24, letterSpacing: "-0.16em" }}
          animate={{ opacity: 1, x: 0, letterSpacing: "-0.05em" }}
          transition={{ ...springFluid, delay: 0.16 }}
          className="flex flex-wrap items-baseline justify-center overflow-visible"
        >
          <motion.span
            animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "linear" }}
            className="inline-block pr-[0.22em] pl-[0.04em] py-1 bg-[linear-gradient(120deg,#A5B4FC_0%,#4ADE80_34%,#38BDF8_66%,#FB7185_100%)] bg-[length:220%_220%] bg-clip-text text-[clamp(2.35rem,9.8vw,3.2rem)] font-black italic leading-none text-transparent"
          >
            2026
          </motion.span>
          <motion.span
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...springFluid, delay: 0.28 }}
            className="inline-block ml-0.5 pr-[0.16em] py-0.5 text-[clamp(1.1rem,4.4vw,1.45rem)] font-light italic tracking-tight text-white/95"
          >
            WRAPPED
          </motion.span>
        </motion.div>
      </div>

      <div className="space-y-1">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-white">
          EVERY AI · ONE STORY
        </p>
        <p className="text-sm text-zinc-300 line-clamp-2">{subtitle}</p>
        {detail && <p className="font-mono text-xs text-indigo-300 line-clamp-1">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Escalating 4-Stage Color-Shifting Counter replicated from Spotify Wrapped 2026:
 * Teal ("Good job") -> Periwinkle ("Bravo") -> Soft Gold ("Wow wow wow") -> Coral ("Wait, how?")
 */
export function EscalatingCounterSlide({
  target,
  unit,
  subtitle,
  detail,
}: {
  target: number;
  unit: string;
  subtitle: string;
  detail?: string;
}) {
  const safeTarget = Math.max(100, target);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let raf = 0;
    const duration = 2200;
    const start = performance.now();

    function frame(now: number) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 2.4);
      setCurrent(Math.round(safeTarget * eased));
      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        setCurrent(safeTarget);
      }
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [safeTarget]);

  const progress = current / safeTarget;
  const stage =
    progress < 0.24
      ? { reaction: "Good job", color: "#34D399" }
      : progress < 0.54
      ? { reaction: "Bravo", color: "#A5B4FC" }
      : progress < 0.84
      ? { reaction: "Wow wow wow", color: "#FDE68A" }
      : { reaction: "Wait, how?", color: "#FB7185" };

  return (
    <div className="space-y-2.5 text-center py-2">
      <motion.p
        key={stage.reaction}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="text-sm font-semibold tracking-tight"
        style={{ color: stage.color }}
      >
        {stage.reaction}
      </motion.p>

      <div
        className="text-[clamp(3rem,12vw,4.3rem)] font-black tracking-[-0.04em] leading-none tabular-nums transition-colors duration-200"
        style={{ color: stage.color }}
      >
        {current.toLocaleString()}
      </div>

      <p className="text-sm font-semibold" style={{ color: stage.color }}>
        {unit}
      </p>

      <div className="pt-1.5 space-y-1">
        <p className="text-sm text-zinc-300 line-clamp-2">{subtitle}</p>
        {detail && <p className="font-mono text-xs text-zinc-400 line-clamp-1">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Total Life Categories Explored ("You jumped between N worlds").
 */
export function CategoryCountSlide({
  count,
  setupLine,
  subtitle,
  pills = [],
  detail,
}: {
  count: string;
  setupLine?: string;
  subtitle: string;
  pills?: string[];
  detail?: string;
}) {
  return (
    <div className="space-y-4 text-center py-1">
      <div className="space-y-1">
        <p className="text-xs font-medium text-zinc-300">{setupLine || "You jumped across"}</p>
        <div className="text-[clamp(3.2rem,13vw,4.5rem)] font-black tracking-[-0.04em] leading-none tabular-nums text-emerald-300">
          <KineticStat value={count} />
        </div>
        <p className="text-sm font-semibold text-white">{subtitle}</p>
      </div>

      {pills.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-1">
          {pills.slice(0, 8).map((pill, idx) => (
            <motion.span
              key={pill}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...springFluid, delay: 0.08 + idx * 0.04 }}
              className="max-w-[152px] truncate rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-sm"
            >
              {pill}
            </motion.span>
          ))}
        </div>
      )}

      {detail && <p className="font-mono text-[11px] text-zinc-400 line-clamp-1">{detail}</p>}
    </div>
  );
}

/**
 * Interactive Spotify "Your top genres"-style 1..5 ranked list with animated equalizer bars.
 */
export function RankedListSlide({
  heading,
  items = [],
}: {
  heading: string;
  items?: WrappedSlide["items"];
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeItems = items.slice(0, 5);
  const activeItem = safeItems[activeIdx];

  return (
    <div
      className="space-y-2.5 text-left px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Tap any vibe to peek inside
        </p>
        <h3 className="text-xl font-bold tracking-tight text-white">{heading}</h3>
      </div>

      <div className="divide-y divide-white/[0.10] border-y border-white/[0.10]">
        {safeItems.map((item, idx) => {
          const isSelected = idx === activeIdx;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`block w-full py-2 px-2 text-left transition-colors ${
                isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.03]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] text-zinc-500 w-3.5 shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-white truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {typeof item.pct === "number" && (
                    <span className="font-mono text-[11px] tabular-nums text-zinc-300">
                      {item.pct}%
                    </span>
                  )}
                  {isSelected ? (
                    <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
                      {[45, 95, 60].map((h, bIdx) => (
                        <motion.span
                          key={bIdx}
                          animate={{ height: [`${h * 0.4}%`, `${h}%`, `${h * 0.5}%`] }}
                          transition={{
                            duration: 0.75 + bIdx * 0.15,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="w-[2px] rounded-full bg-white"
                        />
                      ))}
                    </span>
                  ) : (
                    <Play className="h-3 w-3 text-zinc-500" />
                  )}
                </div>
              </div>

              {typeof item.pct === "number" && (
                <div className="ml-6 mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(6, item.pct)}%` }}
                    transition={{ ...springFluid, delay: idx * 0.05 }}
                    style={{ backgroundColor: item.accent || "#FFFFFF" }}
                    className="h-full rounded-full"
                  />
                </div>
              )}

              {isSelected && item.highlights && item.highlights.length > 0 && (
                <div className="ml-6 mt-2 space-y-1 border-l border-white/20 pl-2.5">
                  {item.highlights.slice(0, 2).map((hl, hIdx) => (
                    <p key={hIdx} className="text-[11px] leading-snug text-indigo-200 break-words">
                      &bull; {hl}
                    </p>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {activeItem && (
        <p className="text-center font-mono text-[11px] text-indigo-300 truncate">
          #{activeIdx + 1} {activeItem.label}
          {activeItem.meta ? ` · ${activeItem.meta}` : ""}
        </p>
      )}
    </div>
  );
}

/**
 * Framed square visual cover + rank stamp + top 4 highlights (fits cleanly inside 9:16).
 */
export function CategorySpotlightSlide({
  setupLine,
  categoryName,
  highlights = [],
  detail,
  rankLabel = "#1",
}: {
  setupLine?: string;
  categoryName: string;
  highlights?: string[];
  detail?: string;
  rankLabel?: string;
}) {
  return (
    <div className="space-y-3 text-center px-1">
      {/* Compact Framed Cover Card matching contact_sheet_3 */}
      <motion.div
        initial={{ scale: 0.88, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={springFluid}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-[linear-gradient(135deg,#4F46E5_0%,#10B981_55%,#38BDF8_100%)] shadow-[0_12px_32px_rgba(79,70,229,0.35)]"
      >
        <span className="font-mono text-lg font-black text-white">
          {rankLabel.split(" ")[0]}
        </span>
      </motion.div>

      <div className="space-y-0.5">
        {setupLine && (
          <p className="font-mono text-[11px] text-zinc-300 line-clamp-1">{setupLine}</p>
        )}
        <KineticChars text={categoryName} className="font-bold text-white leading-[1.06]" />
      </div>

      <div className="space-y-1.5 text-left">
        {highlights.slice(0, 4).map((item, idx) => (
          <motion.div
            key={`${item}-${idx}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...springFluid, delay: 0.08 + idx * 0.05 }}
            className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/35 px-3 py-1.5 text-xs backdrop-blur-sm"
          >
            <span className="font-mono text-[10px] text-zinc-400 shrink-0">0{idx + 1}</span>
            <span className="font-medium text-white truncate">{item}</span>
          </motion.div>
        ))}
      </div>

      {detail && <p className="font-mono text-[11px] text-indigo-300 line-clamp-1">{detail}</p>}
    </div>
  );
}

const SEASON_META: Record<
  SeasonalEra["quarter"],
  { label: string; title: string; fullMonths: string }
> = {
  Q1: { label: "Early", title: "Early 2026", fullMonths: "January to March" },
  Q2: { label: "Spring", title: "Spring 2026", fullMonths: "April to June" },
  Q3: { label: "Summer", title: "Summer 2026", fullMonths: "July to September" },
  Q4: { label: "Late", title: "Late 2026", fullMonths: "October to December" },
};

/**
 * Interactive Early/Spring/Summer/Late Season Switcher with overlapping colored orbital bubbles.
 */
export function SeasonalErasSlide({
  subtitle,
  eras = [],
}: {
  subtitle: string;
  eras?: SeasonalEra[];
}) {
  const [selectedQ, setSelectedQ] = useState(0);
  const safeEras = eras.slice(0, 4);
  const active = safeEras[selectedQ];
  const activeSeason = active ? SEASON_META[active.quarter] : null;
  const orbColors = ["#818CF8", "#F472B6", "#34D399", "#38BDF8"];

  return (
    <div className="space-y-3 text-center px-1">
      <div className="space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Same us, different chapters
        </p>
        <h3 className="text-lg font-bold tracking-tight text-white">{subtitle}</h3>
      </div>

      {/* Overlapping Circular Era Bubbles */}
      <div className="relative mx-auto flex h-20 items-center justify-center">
        {safeEras.map((era, idx) => {
          const isCurrent = idx === selectedQ;
          const season = SEASON_META[era.quarter];
          return (
            <motion.button
              key={era.quarter}
              type="button"
              onClick={() => setSelectedQ(idx)}
              animate={{
                scale: isCurrent ? 1.18 : 0.86,
                opacity: isCurrent ? 1 : 0.45,
                y: isCurrent ? -2 : 4,
              }}
              transition={springFluid}
              style={{
                background: `radial-gradient(circle at 30% 30%, ${orbColors[idx]}, rgba(22,22,24,0.9))`,
              }}
              className={`-mx-1.5 flex h-14 w-14 items-center justify-center rounded-full border font-mono text-[11px] font-bold text-white shadow-lg ${
                isCurrent ? "z-20 border-white/60" : "z-10 border-white/20"
              }`}
            >
              {season?.label ?? era.quarter}
            </motion.button>
          );
        })}
      </div>

      {active && activeSeason && (
        <div className="rounded-xl border border-white/[0.12] bg-black/45 px-4 py-3 text-left backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
            <span style={{ color: orbColors[selectedQ] }} className="font-bold truncate">
              {activeSeason.title} · {activeSeason.fullMonths}
            </span>
            <span className="text-zinc-400 truncate max-w-[120px] shrink-0">
              {active.headline_category}
            </span>
          </div>
          {active.month_breakdown &&
          active.month_breakdown.filter((m) => !isMissingMonthTopic(m.topic)).length > 0 ? (
            <div className="space-y-1.5 pt-0.5">
              {active.month_breakdown
                .filter((m) => !isMissingMonthTopic(m.topic))
                .slice(0, 3)
                .map((m) => (
                <div key={m.month} className="flex items-start gap-2 text-xs">
                  <span
                    style={{ color: orbColors[selectedQ] }}
                    className="w-7 shrink-0 font-mono text-[11px] font-bold uppercase"
                  >
                    {m.month}
                  </span>
                  <span className="text-white/95 font-medium leading-snug line-clamp-1">
                    {m.topic}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-white line-clamp-1">
              {isMissingMonthTopic(active.highlight)
                ? "Picked up momentum in later months"
                : active.highlight}
            </p>
          )}
        </div>
      )}

      {/* Season Pill Selector Bar */}
      <div className="inline-flex rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-sm">
        {safeEras.map((era, idx) => {
          const isCurrent = idx === selectedQ;
          const season = SEASON_META[era.quarter];
          return (
            <button
              key={era.quarter}
              type="button"
              onClick={() => setSelectedQ(idx)}
              className={`relative rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                isCurrent ? "text-[#0D0D0F]" : "text-zinc-400 hover:text-white"
              }`}
            >
              {isCurrent && (
                <motion.span
                  layoutId="era-pill-active"
                  transition={springFluid}
                  className="absolute inset-0 -z-10 rounded-full bg-white"
                />
              )}
              {season?.label ?? era.quarter}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Chemistry Orbiting 3D Tokens + Layered Chrome Heart-to-Padlock Status Flip (contact_sheet_2 rows 3-4).
 */
export function RelationshipStatusSlide({
  statusTitle,
  badge,
  caption,
  detail,
}: {
  statusTitle: string;
  badge?: string;
  caption: string;
  detail?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setLocked(true), 450);
    return () => clearTimeout(t);
  }, [revealed]);

  if (!revealed) {
    return (
      <div className="space-y-4 text-center py-4" data-interactive="true" onClick={() => setRevealed(true)}>
        <p className="text-xs font-medium text-zinc-300">
          What kind of duo were we in 2026?
        </p>
        <motion.button
          type="button"
          onClick={() => setRevealed(true)}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className="mx-auto flex h-28 w-28 flex-col items-center justify-center rounded-full border border-white/30 bg-[linear-gradient(135deg,#4F46E5_0%,#2DD4BF_55%,#FB7185_100%)] shadow-[0_0_48px_rgba(99,102,241,0.48)]"
        >
          <Heart className="h-8 w-8 text-white fill-white/30" />
          <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
            Tap to reveal
          </span>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-center py-1" data-interactive="true" onClick={() => setLocked((l) => !l)}>
      <p className="text-xs font-medium text-zinc-300">
        Your best-friend AI dynamic (tap emblem)
      </p>

      {/* Orbiting Tokens + 3D Heart <-> Padlock Centerpiece */}
      <div className="relative mx-auto flex h-28 w-44 items-center justify-center [perspective:900px]">
        {/* Orbiting Chemistry Tokens */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute inset-0"
        >
          <span className="absolute left-2 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/10 text-rose-300">
            <Heart className="h-3.5 w-3.5" />
          </span>
          <span className="absolute right-2 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/10 text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="absolute left-3 bottom-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/10 text-indigo-300">
            <KeyRound className="h-3.5 w-3.5" />
          </span>
        </motion.div>

        <motion.div
          animate={{ rotateY: locked ? 180 : 0, scale: locked ? 1 : 0.92 }}
          transition={{ type: "spring", stiffness: 210, damping: 18 }}
          className="relative h-20 w-20 cursor-pointer [transform-style:preserve-3d]"
        >
          {/* Front: Layered Iridescent Heart */}
          <div
            style={{
              transform: "rotateY(0deg) translateZ(2px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              opacity: locked ? 0 : 1,
              transition: "opacity 0.14s ease",
            }}
            className="absolute inset-0 flex items-center justify-center rounded-full border border-white/30 bg-[linear-gradient(135deg,#34D399_0%,#6366F1_50%,#FB7185_100%)] shadow-[0_0_36px_rgba(251,113,133,0.45)]"
          >
            <Heart className="h-8 w-8 text-white fill-white/25" />
          </div>
          {/* Back: Metallic Iridescent Padlock */}
          <div
            style={{
              transform: "rotateY(180deg) translateZ(2px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              opacity: locked ? 1 : 0,
              transition: "opacity 0.14s ease",
            }}
            className="absolute inset-0 flex items-center justify-center rounded-full border border-white/30 bg-[linear-gradient(135deg,#4F46E5_0%,#2DD4BF_55%,#F472B6_100%)] shadow-[0_0_40px_rgba(99,102,241,0.5)]"
          >
            <Lock className="h-8 w-8 text-white" />
          </div>
        </motion.div>
      </div>

      <div className="space-y-1.5">
        {badge && (
          <span className="inline-block rounded-full border border-white/15 bg-white/[0.08] px-3 py-0.5 font-mono text-[10px] font-semibold tracking-widest text-indigo-200">
            {badge}
          </span>
        )}
        <KineticChars text={statusTitle} className="font-extrabold text-white" />
      </div>

      <p className="mx-auto max-w-[28ch] text-sm text-zinc-300 leading-snug line-clamp-2">
        {caption}
      </p>
      {detail && <p className="font-mono text-xs text-zinc-400 line-clamp-1">{detail}</p>}
    </div>
  );
}

/**
 * Rolling AI Thinking Age counter (13 -> target age on reveal, with transparent logic note).
 */
export function ThinkingAgeSlide({
  age,
  setupLine,
  caption,
  detail,
}: {
  age: string;
  setupLine?: string;
  caption: string;
  detail?: string;
}) {
  const targetNum = Math.max(18, parseInt(age, 10) || 26);
  const [revealed, setRevealed] = useState(false);
  const [displayAge, setDisplayAge] = useState(13);

  useEffect(() => {
    if (!revealed) return;
    let raf = 0;
    const duration = 950;
    const start = performance.now();

    function frame(now: number) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 2.5);
      setDisplayAge(Math.round(13 + (targetNum - 13) * eased));
      if (p < 1) raf = requestAnimationFrame(frame);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [targetNum, revealed]);

  if (!revealed) {
    return (
      <div
        className="space-y-4 text-center py-4"
        onClick={(e) => {
          e.stopPropagation();
          setRevealed(true);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-medium text-zinc-300">
          {setupLine || "Ready to see how old your prompting style thinks?"}
        </p>
        <motion.button
          type="button"
          onClick={() => setRevealed(true)}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className="mx-auto flex h-28 w-28 flex-col items-center justify-center rounded-full border border-indigo-300/40 bg-indigo-500/20 shadow-[0_0_40px_rgba(99,102,241,0.35)]"
        >
          <span className="text-3xl font-black text-indigo-200">?</span>
          <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
            Tap to reveal
          </span>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-center py-2">
      <p className="text-xs font-medium text-zinc-300">
        {setupLine || "Your 2026 AI thinking age"}
      </p>
      <div className="text-[clamp(4.2rem,16vw,5.6rem)] font-black tracking-[-0.04em] leading-none tabular-nums text-[#A5B4FC]">
        {displayAge}
      </div>
      <p className="mx-auto max-w-[26ch] text-sm text-zinc-200 leading-snug line-clamp-2">
        {caption}
      </p>
      {detail && <p className="font-mono text-xs text-zinc-400 line-clamp-1">{detail}</p>}
      <p className="font-mono text-[10px] text-zinc-500 line-clamp-1">
        Based on your topic breadth, depth &amp; peak focus hours
      </p>
    </div>
  );
}

/**
 * 3-Theme Switchable Summary Poster inside the 9:16 card (contact_sheet_4 row 4).
 */
export function SummaryPosterSlide({
  report,
  themeIdx,
  onThemeChange,
}: {
  report: WrappedReportPayload;
  themeIdx: number;
  onThemeChange: (idx: number) => void;
}) {
  const topAI = report.provider_breakdown[0];
  const themes = [
    { name: "Bento", bg: "bg-black/55 border-white/15" },
    {
      name: "Chroma",
      bg: "bg-[linear-gradient(135deg,rgba(49,46,129,0.72),rgba(16,185,129,0.35),rgba(13,13,15,0.85))] border-indigo-300/30",
    },
    { name: "Receipt", bg: "bg-[#111114]/90 border-emerald-400/25" },
  ];
  const activeTheme = themes[themeIdx % themes.length];

  return (
    <div
      className="space-y-2.5"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className={`rounded-2xl border p-4 text-left backdrop-blur-md space-y-3 ${activeTheme.bg}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
              2026 Snapshot
            </p>
            <span className="text-sm font-black tracking-tight text-white truncate block">
              {report.archetype}
            </span>
          </div>
          <span className="font-mono text-[10px] text-indigo-300 shrink-0">
            {report.relationship_status?.title || "AI Bestie"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-[11px]">
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
              Top AI Used
            </p>
            <p className="font-bold text-white truncate">
              {topAI ? `${topAI.display_name} (${topAI.share_pct}%)` : report.top_provider}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
              Peak Month
            </p>
            <p className="font-bold text-emerald-300 truncate">
              {report.peak_month || "Full Year"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5 text-[11px]">
          <div>
            <span className="font-mono text-[9px] uppercase text-zinc-400">Messages Sent</span>
            <p className="font-mono text-base font-black text-white tabular-nums">
              {report.total_prompts.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="font-mono text-[9px] uppercase text-zinc-400">Thinking Age</span>
            <p className="font-mono text-base font-black text-[#A5B4FC] tabular-nums">
              {report.thinking_age?.age ?? 25} yrs
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5 text-[11px]">
          <div className="min-w-0">
            <span className="font-mono text-[9px] uppercase text-zinc-400">Global Rank</span>
            <p className="font-semibold text-white truncate">
              {report.global_rank?.percentile || "Top 5%"}
            </p>
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[9px] uppercase text-zinc-400">Chat Style</span>
            <p className="font-semibold text-white truncate">
              {report.prompt_style?.title || "Direct"}
            </p>
          </div>
        </div>
      </div>

      {/* 3-Theme Card Switcher */}
      <div className="flex items-center justify-center gap-1.5">
        {themes.map((t, idx) => (
          <button
            key={t.name}
            type="button"
            onClick={() => onThemeChange(idx)}
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors ${
              idx === themeIdx
                ? "bg-white text-[#0D0D0F] font-semibold"
                : "border border-white/15 bg-black/40 text-zinc-300 hover:text-white"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}

interface TradingCardItem {
  rank: number;
  name: string;
  tier: string;
  share: string;
  role: string;
  backLine: string;
  gradient: string;
}

const CARD_GRADIENTS = [
  "linear-gradient(135deg, #312E81 0%, #4F46E5 45%, #10B981 100%)",
  "linear-gradient(135deg, #1E3A8A 0%, #2563EB 50%, #38BDF8 100%)",
  "linear-gradient(135deg, #4C1D95 0%, #9333EA 50%, #FB7185 100%)",
  "linear-gradient(135deg, #064E3B 0%, #059669 50%, #6EE7B7 100%)",
  "linear-gradient(135deg, #3F2E56 0%, #7C3AED 45%, #F472B6 100%)",
];

/**
 * Interactive Foil Pack Tear-Open -> Top-5 Holographic Trading Cards with peeking edges & #1 sparkle.
 */
export function TradingCardPackSlide({
  report,
  onInteract,
  onCardChange,
}: {
  report: WrappedReportPayload;
  onInteract?: () => void;
  onCardChange?: (idx: number) => void;
}) {
  const [packOpened, setPackOpened] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cardPointerStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    onCardChange?.(cardIdx);
  }, [cardIdx, onCardChange]);

  useEffect(() => {
    const t = setTimeout(() => setPackOpened(true), 850);
    return () => clearTimeout(t);
  }, []);

  const cards: TradingCardItem[] = [];
  const cats = report.life_categories ?? [];

  cats.slice(0, 5).forEach((cat, idx) => {
    cards.push({
      rank: idx + 1,
      name: cat.name,
      tier: `${cat.highlights.length} ITEMS`,
      share: `${cat.share_pct}% share`,
      role: "Top Category",
      backLine: cat.highlights.slice(0, 2).join(" · ") || report.archetype,
      gradient: CARD_GRADIENTS[idx % CARD_GRADIENTS.length],
    });
  });

  if (cards.length < 3) {
    report.provider_breakdown.slice(0, 5 - cards.length).forEach((p) => {
      cards.push({
        rank: cards.length + 1,
        name: p.display_name || p.account_label,
        tier: p.tier.toUpperCase(),
        share: p.prompts_count > 0 ? `${p.prompts_count} prompts` : `${p.share_pct}% share`,
        role: p.surface === "coding_agent" ? "Coding Agent" : "AI Companion",
        backLine: `${report.club_name || "2026 stack"} (${report.peak_month || "October"})`,
        gradient: CARD_GRADIENTS[cards.length % CARD_GRADIENTS.length],
      });
    });
  }

  if (cards.length === 0) {
    cards.push({
      rank: 1,
      name: report.top_provider || "AI Companion",
      tier: report.top_tier.toUpperCase(),
      share: "100% focus",
      role: report.archetype,
      backLine: report.book_title || "2026 AIwrapped",
      gradient: CARD_GRADIENTS[0],
    });
  }

  const active = cards[Math.min(cardIdx, cards.length - 1)];

  function stepCard(delta: number) {
    onInteract?.();
    setFlipped(false);
    setCardIdx((prev) => (prev + delta + cards.length) % cards.length);
  }

  if (!packOpened) {
    return (
      <div
        className="space-y-3 text-center"
        onClick={(e) => {
          e.stopPropagation();
          onInteract?.();
          setPackOpened(true);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <motion.button
          type="button"
          onClick={() => setPackOpened(true)}
          initial={{ scale: 0.9, rotate: -3 }}
          animate={{ scale: 1, rotate: [0, -1.5, 1.5, 0] }}
          transition={{ duration: 0.7 }}
          className="relative mx-auto flex h-[285px] w-[225px] flex-col justify-between overflow-hidden rounded-[22px] border border-white/35 bg-[linear-gradient(135deg,#27272A_0%,#52525B_40%,#A5B4FC_75%,#18181B_100%)] p-5 text-left shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        >
          {/* Tear-off foil seam */}
          <div className="border-b-2 border-dashed border-white/40 pb-2 font-mono text-[10px] tracking-[0.2em] text-white/80">
            OPENING TOP 5 PACK
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-black leading-[0.95] tracking-tight text-white">
              Your Top {cards.length}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/85">
              2026 AIWRAPPED
            </p>
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-white/75">
            <span>TRADING CARD PACK</span>
            <span>#1-{cards.length}</span>
          </div>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-center">
      <div className="space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Your Top {cards.length} Pack · #{active.rank}
        </p>
        <p className="text-xs text-zinc-300">Tap card to flip</p>
      </div>

      {/* 3D Perspective Card + Peeking Adjacent Cards */}
      <div
        className="relative mx-auto flex items-center justify-center"
        onPointerDown={(e) => {
          cardPointerStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = cardPointerStart.current;
          cardPointerStart.current = null;
          if (!start) return;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            e.stopPropagation();
            stepCard(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => { cardPointerStart.current = null; }}
        onPointerLeave={() => { cardPointerStart.current = null; }}
      >
        {cards.length > 1 && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 h-[230px] w-8 rounded-l-2xl border border-white/15 bg-white/[0.06] -rotate-3"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-4 h-[230px] w-8 rounded-r-2xl border border-white/15 bg-white/[0.06] rotate-3"
            />
          </>
        )}

        {/* 4-Point Sparkle Accent on #1 Card */}
        {active.rank === 1 && (
          <motion.span
            animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="pointer-events-none absolute -top-2 right-12 z-20 text-white"
          >
            <Sparkles className="h-4 w-4" />
          </motion.span>
        )}

        <div className="relative z-10 w-[228px] [perspective:1100px]">
          <motion.button
            type="button"
            onClick={() => {
              onInteract?.();
              setFlipped((f) => !f);
            }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={springFluid}
            className="relative h-[266px] w-full text-left [transform-style:preserve-3d] focus:outline-none"
            aria-label={`Flip trading card for ${active.name}`}
          >
            {/* Front Face (hidden cleanly via opacity+visibility+WebkitBackfaceVisibility so Safari never bleeds mirrored text) */}
            <div
              style={{
                backgroundImage: active.gradient,
                transform: "rotateY(0deg) translateZ(2px)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: flipped ? 0 : 1,
                pointerEvents: flipped ? "none" : "auto",
                transition: "opacity 0.14s ease",
              }}
              className="absolute inset-0 flex overflow-hidden rounded-[20px] border border-white/25 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.22)_0%,transparent_42%,rgba(255,255,255,0.12)_100%)]"
              />

              <div className="relative z-10 flex flex-1 flex-col justify-between pr-5 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-black/35 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                    #{active.rank}
                  </span>
                  <RotateCw className="h-3.5 w-3.5 text-white/75" />
                </div>

                <div className="space-y-1 min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-white/80">
                    {active.role}
                  </p>
                  <h3 className="text-xl font-black tracking-[-0.03em] leading-tight text-white line-clamp-2">
                    {active.name}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-white/20 pt-2.5 font-mono text-[10px]">
                  <div>
                    <span className="block text-white/65">STAT</span>
                    <span className="font-bold text-white">{active.share}</span>
                  </div>
                  <div>
                    <span className="block text-white/65">DEPTH</span>
                    <span className="font-bold text-white">{active.tier}</span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-center border-l border-white/20 pl-2">
                <span
                  style={{ writingMode: "vertical-rl" }}
                  className="rotate-180 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/85"
                >
                  2026 WRAPPED
                </span>
              </div>
            </div>

            {/* Back Face */}
            <div
              style={{
                backgroundImage: active.gradient,
                transform: "rotateY(180deg) translateZ(2px)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: flipped ? 1 : 0,
                pointerEvents: flipped ? "auto" : "none",
                transition: "opacity 0.14s ease",
              }}
              className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[20px] border border-white/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-white/80">
                <span>CARD #{active.rank}</span>
                <span>CORE MEMORY</span>
              </div>

              <div className="space-y-2 min-w-0">
                <p className="text-sm font-bold tracking-tight text-white leading-snug break-words">
                  {active.backLine}
                </p>
                <p className="font-mono text-[11px] text-white/80 truncate">
                  Duo: {report.relationship_status?.title || report.archetype}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-white/20 pt-3 font-mono text-[10px] text-white/80">
                <span>{report.archetype}</span>
                <span>AI-WRAPPED</span>
              </div>
            </div>
          </motion.button>
        </div>
      </div>

      {/* Card Switcher Dots + Arrows */}
      {cards.length > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => stepCard(-1)}
            aria-label="Previous card"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white hover:bg-black/60"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-1.5">
            {cards.map((c, idx) => (
              <button
                key={c.rank}
                type="button"
                aria-label={`Card ${idx + 1}`}
                onClick={() => {
                  onInteract?.();
                  setFlipped(false);
                  setCardIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === cardIdx ? "w-5 bg-white" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => stepCard(1)}
            aria-label="Next card"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white hover:bg-black/60"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Smooth SVG spline area chart of January to December activity with peak marker and month axis.
 */
export function AITimelineChart({
  counts,
  peakMonth,
  selectedIdx,
  onSelectMonth,
}: {
  counts: number[];
  peakMonth?: string;
  selectedIdx?: number;
  onSelectMonth?: (idx: number) => void;
}) {
  const safeCounts = counts.length === 12 ? counts : new Array<number>(12).fill(0);
  const maxVal = Math.max(1, ...safeCounts);

  let peakIdx = 0;
  safeCounts.forEach((v, idx) => {
    if (v > safeCounts[peakIdx]) peakIdx = idx;
  });
  const activeIdx = typeof selectedIdx === "number" ? selectedIdx : peakIdx;

  const width = 320;
  const height = 100;
  const padX = 12;
  const padY = 16;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const pts = safeCounts.map((val, idx) => {
    const x = padX + (idx / 11) * usableW;
    const y = height - padY - (val / maxVal) * usableH;
    return { x, y, val };
  });

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const cx = ((curr.x + next.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-400">
          {onSelectMonth ? "Tap a month to see what you did" : "2026 Usage Momentum"}
        </span>
        <span className="font-mono font-semibold text-emerald-300">
          Peak: {peakMonth || SHORT_MONTHS[peakIdx]}
        </span>
      </div>

      <div className="relative rounded-xl border border-white/[0.08] bg-black/35 p-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible">
          <defs>
            <linearGradient id="aiw-spline-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="aiw-spline-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="55%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill="url(#aiw-spline-fill)" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#aiw-spline-stroke)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {pts.map((p, idx) => (
            <circle
              key={idx}
              cx={p.x}
              cy={p.y}
              r={idx === activeIdx ? 5.5 : idx === peakIdx ? 4 : 2.5}
              fill={idx === activeIdx ? "#FFFFFF" : idx === peakIdx ? "#34D399" : "#E4E4E7"}
              stroke={idx === activeIdx ? "#34D399" : "#0D0D0F"}
              strokeWidth={idx === activeIdx || idx === peakIdx ? 1.8 : 0}
              className={onSelectMonth ? "cursor-pointer" : undefined}
              onClick={() => onSelectMonth?.(idx)}
            />
          ))}
        </svg>

        {onSelectMonth ? (
          <div className="mt-1.5 grid grid-cols-12 gap-0.5 font-mono text-[8px]">
            {SHORT_MONTHS.map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMonth(idx)}
                className={`rounded py-0.5 text-center transition-colors ${
                  idx === activeIdx
                    ? "bg-white text-[#0D0D0F] font-bold"
                    : idx === peakIdx
                    ? "text-emerald-300 hover:bg-white/10"
                    : "text-zinc-500 hover:text-white"
                }`}
              >
                {m.slice(0, 1)}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-1 flex items-center justify-between px-1 font-mono text-[9px] text-zinc-400">
            <span>Jan</span>
            <span>Mar</span>
            <span>May</span>
            <span>Jul</span>
            <span>Sep</span>
            <span>Dec</span>
          </div>
        )}
      </div>
    </div>
  );
}

export { springSnappy };
