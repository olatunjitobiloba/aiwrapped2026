"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { RotateCw, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { springFluid } from "@/lib/motion";
import type { SeasonalEra, WrappedReportPayload, WrappedSlide } from "@/lib/types";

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
 * Adaptive After Effects Range-Selector style letter-by-letter reveal (zero horizontal clipping).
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
      ? "text-[clamp(2rem,8.5vw,2.85rem)]"
      : text.length <= 22
      ? "text-[clamp(1.6rem,6.6vw,2.2rem)]"
      : "text-[clamp(1.35rem,5.4vw,1.8rem)]";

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
 * Vector concentric sonar ring badge paired with /animations/sonar-pulse.json.
 */
export function SonarVectorBadge() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex h-11 w-11 items-center justify-center"
    >
      <motion.span
        animate={{ scale: [0.45, 1.2], opacity: [0.85, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
        className="absolute inset-0 rounded-full border-2 border-indigo-300/80"
      />
      <motion.span
        animate={{ scale: [0.35, 1.0], opacity: [0.9, 0.1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut", delay: 0.7 }}
        className="absolute inset-1.5 rounded-full border-2 border-emerald-400/80"
      />
      <span className="h-2.5 w-2.5 rounded-full bg-white" />
    </div>
  );
}

/**
 * Spotify Wrapped 2026 Giant Chroma-Filled "2026" Title Reveal with Gooey Liquid Morph entrance.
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
    const t = setTimeout(() => setSettled(true), 520);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-3.5 text-center">
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <defs>
          <filter id="ae-gooey-morph">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -8"
              result="goo"
            />
          </filter>
        </defs>
      </svg>

      <SonarVectorBadge />

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300"
      >
        {setupLine || "Your full year with AI"}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, letterSpacing: "-0.22em", scale: 0.86 }}
        animate={{ opacity: 1, letterSpacing: "-0.06em", scale: 1 }}
        transition={springFluid}
        style={!settled ? { filter: "url(#ae-gooey-morph)" } : undefined}
        className="select-none py-0.5"
      >
        <motion.span
          animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          className="inline-block bg-[linear-gradient(120deg,#A5B4FC_0%,#4ADE80_34%,#38BDF8_66%,#FB7185_100%)] bg-[length:220%_220%] bg-clip-text text-[clamp(4.2rem,15vw,5.8rem)] font-black italic leading-[0.88] text-transparent"
        >
          2026
        </motion.span>
      </motion.div>

      <div className="space-y-1">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-white">
          AIWRAPPED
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
 * Slide 04: Total Life Categories Explored ("You jumped between N worlds").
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
        <div className="text-[clamp(3.2rem,13vw,4.6rem)] font-black tracking-[-0.04em] leading-none tabular-nums text-emerald-300">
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
 * Slide 05: Spotify-style numbered "Your Top 5 Categories" list inside the 9:16 frame.
 */
export function RankedListSlide({
  heading,
  items = [],
}: {
  heading: string;
  items?: WrappedSlide["items"];
}) {
  return (
    <div className="space-y-3.5 text-left px-1">
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Full-Year Focus
        </p>
        <h3 className="text-xl font-bold tracking-tight text-white">{heading}</h3>
      </div>

      <div className="divide-y divide-white/[0.10] border-y border-white/[0.10]">
        {items.slice(0, 5).map((item, idx) => (
          <div key={item.label} className="py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-[11px] text-zinc-500 w-3.5 shrink-0">
                  {idx + 1}
                </span>
                <span className="font-semibold text-white truncate">{item.label}</span>
              </div>
              {typeof item.pct === "number" && (
                <span className="font-mono text-[11px] tabular-nums text-zinc-300 shrink-0">
                  {item.pct}%
                </span>
              )}
            </div>
            {typeof item.pct === "number" && (
              <div className="ml-6 h-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(6, item.pct)}%` }}
                  transition={{ ...springFluid, delay: idx * 0.06 }}
                  style={{ backgroundColor: item.accent || "#FFFFFF" }}
                  className="h-full rounded-full"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slides 06-08: Individual Category Spotlight showing crisp top 5 highlights (zero overflow).
 */
export function CategorySpotlightSlide({
  setupLine,
  categoryName,
  highlights = [],
  detail,
}: {
  setupLine?: string;
  categoryName: string;
  highlights?: string[];
  detail?: string;
}) {
  return (
    <div className="space-y-3.5 text-center px-1">
      <div className="space-y-1">
        {setupLine && (
          <p className="font-mono text-[11px] text-zinc-300 line-clamp-1">{setupLine}</p>
        )}
        <KineticChars text={categoryName} className="font-bold text-white leading-[1.06]" />
      </div>

      <div className="space-y-1.5 text-left">
        {highlights.slice(0, 5).map((item, idx) => (
          <motion.div
            key={`${item}-${idx}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...springFluid, delay: 0.08 + idx * 0.05 }}
            className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-black/35 px-3 py-2 text-xs backdrop-blur-sm"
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

/**
 * Slide 09: 4-Season Quarter Evolution (Q1 Jan-Mar -> Q4 Oct-Dec).
 */
export function SeasonalErasSlide({
  subtitle,
  eras = [],
}: {
  subtitle: string;
  eras?: SeasonalEra[];
}) {
  return (
    <div className="space-y-3.5 text-left px-1">
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Jan to Dec Arc
        </p>
        <h3 className="text-xl font-bold tracking-tight text-white">{subtitle}</h3>
      </div>

      <div className="space-y-2">
        {eras.slice(0, 4).map((era, idx) => (
          <motion.div
            key={era.quarter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springFluid, delay: idx * 0.06 }}
            className="rounded-xl border border-white/[0.10] bg-black/35 px-3.5 py-2.5 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="font-bold text-indigo-300">
                {era.quarter} · {era.months}
              </span>
              <span className="text-zinc-300 truncate max-w-[155px]">
                {era.headline_category}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-white line-clamp-1">{era.highlight}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slide 10: Deterministic Spotify-Style Relationship Status ("Open Relationship", "Happily Married", etc.).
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
  return (
    <div className="space-y-4 text-center py-2">
      <p className="text-xs font-medium text-zinc-300">Your 2026 AI status</p>

      <motion.div
        initial={{ scale: 0.72, rotate: -10, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={springFluid}
        className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-[linear-gradient(135deg,rgba(99,102,241,0.45),rgba(74,222,128,0.35),rgba(251,113,133,0.4))] shadow-[0_0_40px_rgba(99,102,241,0.35)]"
      >
        <Lock className="h-8 w-8 text-white" />
      </motion.div>

      <div className="space-y-2">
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
 * Slide 11: Deterministic AI Thinking Age.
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
  return (
    <div className="space-y-3 text-center py-2">
      <p className="text-xs font-medium text-zinc-300">
        {setupLine || "Your 2026 AI thinking age"}
      </p>
      <div className="text-[clamp(4.2rem,16vw,5.6rem)] font-black tracking-[-0.04em] leading-none tabular-nums text-[#A5B4FC]">
        <KineticStat value={age} />
      </div>
      <p className="mx-auto max-w-[26ch] text-sm text-zinc-200 leading-snug line-clamp-2">
        {caption}
      </p>
      {detail && <p className="font-mono text-xs text-zinc-400 line-clamp-1">{detail}</p>}
    </div>
  );
}

/**
 * Slide 15: Spotify-style 2-Column Bento Summary Poster inside the 9:16 card.
 */
export function SummaryPosterSlide({ report }: { report: WrappedReportPayload }) {
  const topCats = (report.life_categories ?? []).slice(0, 5);
  const topAIs = report.provider_breakdown.slice(0, 3);

  return (
    <div className="rounded-2xl border border-white/15 bg-black/50 p-4 text-left backdrop-blur-md space-y-3">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="text-xs font-bold tracking-tight text-white">{report.archetype}</span>
        <span className="font-mono text-[10px] text-indigo-300">
          {report.relationship_status?.title || "AIwrapped 2026"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[11px]">
        <div className="space-y-1.5 min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
            Top Categories
          </p>
          {topCats.map((cat, idx) => (
            <div key={cat.id} className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono text-[10px] text-zinc-500">{idx + 1}</span>
              <span className="truncate font-medium text-white">{cat.name}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
            AI Stack
          </p>
          {topAIs.map((ai, idx) => (
            <div key={`${ai.provider}-${idx}`} className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono text-[10px] text-zinc-500">{idx + 1}</span>
              <span className="truncate font-medium text-white">{ai.display_name}</span>
            </div>
          ))}
          <div className="pt-1">
            <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">Peak Month</p>
            <p className="font-semibold text-emerald-300 truncate">
              {report.peak_month || "October"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5 text-[11px]">
        <div>
          <span className="font-mono text-[9px] uppercase text-zinc-400">Total Tally</span>
          <p className="font-mono font-bold text-white tabular-nums">
            {report.total_prompts.toLocaleString()}
          </p>
        </div>
        <div>
          <span className="font-mono text-[9px] uppercase text-zinc-400">Thinking Age</span>
          <p className="font-mono font-bold text-[#A5B4FC] tabular-nums">
            {report.thinking_age?.age ?? 25} yrs
          </p>
        </div>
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
 * Interactive Flippable Top-5 Holographic Trading Card Pack with vertical "2026 WRAPPED" stamp.
 */
export function TradingCardPackSlide({
  report,
  onInteract,
}: {
  report: WrappedReportPayload;
  onInteract?: () => void;
}) {
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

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

  return (
    <div
      className="space-y-3 text-center"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Your Top {cards.length} Pack · #{active.rank}
        </p>
        <p className="text-xs text-zinc-300">Tap card to flip</p>
      </div>

      {/* 3D Perspective Card */}
      <div className="mx-auto w-[230px] [perspective:1100px]">
        <motion.button
          type="button"
          onClick={() => {
            onInteract?.();
            setFlipped((f) => !f);
          }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={springFluid}
          className="relative h-[272px] w-full text-left [transform-style:preserve-3d] focus:outline-none"
          aria-label={`Flip trading card for ${active.name}`}
        >
          {/* Front Face */}
          <div
            style={{ backgroundImage: active.gradient }}
            className="absolute inset-0 flex overflow-hidden rounded-[20px] border border-white/25 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] [backface-visibility:hidden]"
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

            {/* Vertical "2026 WRAPPED" Edge Stamp */}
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
              transform: "rotateY(180deg)",
            }}
            className="absolute inset-0 flex flex-col justify-between rounded-[20px] border border-white/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] [backface-visibility:hidden]"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-white/80">
              <span>CARD #{active.rank}</span>
              <span>HIGHLIGHT</span>
            </div>

            <div className="space-y-2">
              <p className="text-base font-bold tracking-tight text-white leading-snug line-clamp-3">
                {active.backLine}
              </p>
              <p className="font-mono text-[11px] text-white/80">
                Status: {report.relationship_status?.title || report.archetype}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-white/20 pt-3 font-mono text-[10px] text-white/80">
              <span>{report.archetype}</span>
              <span>AIWRAPPED</span>
            </div>
          </div>
        </motion.button>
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

const MONTH_LETTERS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/**
 * 12-month J..D activity bars inspired by Spotify Wrapped's "Print the receipt" frame.
 */
export function MonthlyReceiptBars({ counts }: { counts: number[] }) {
  const safeCounts = counts.length === 12 ? counts : new Array<number>(12).fill(0);
  const maxVal = Math.max(1, ...safeCounts);

  return (
    <div className="grid grid-cols-12 items-end gap-1.5 h-20 pt-2">
      {safeCounts.map((val, idx) => {
        const pct = val > 0 ? Math.max(14, Math.round((val / maxVal) * 100)) : 8;
        const isPeak = val > 0 && val === maxVal;
        return (
          <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <motion.div
              initial={{ height: "8%" }}
              animate={{ height: `${pct}%` }}
              transition={{ ...springFluid, delay: idx * 0.03 }}
              title={`${MONTH_LETTERS[idx]}: ${val}`}
              className={`w-full rounded-t-sm ${
                isPeak ? "bg-emerald-400" : val > 0 ? "bg-white/80" : "bg-white/12"
              }`}
            />
            <span className="font-mono text-[10px] text-zinc-500">
              {MONTH_LETTERS[idx]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
