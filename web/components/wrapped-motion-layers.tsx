"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { RotateCw, ChevronLeft, ChevronRight } from "lucide-react";
import { springFluid, springSnappy } from "@/lib/motion";
import type { WrappedReportPayload } from "@/lib/types";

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
 * Staggered kinetic word reveal.
 */
export function KineticHeadline({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springFluid, delay: idx * 0.045 }}
          className="inline-block mr-[0.26em]"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * After Effects Range-Selector style letter-by-letter reveal (keeps words unbroken).
 */
export function KineticChars({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span className={className}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.24em]">
          {word.split("").map((ch, cIdx) => {
            const delay = 0.06 + charIndex * 0.015;
            charIndex += 1;
            return (
              <motion.span
                key={`${wIdx}-${cIdx}`}
                initial={{ opacity: 0, y: "50%", scale: 0.88 }}
                animate={{ opacity: 1, y: "0%", scale: 1 }}
                transition={{ ...springFluid, delay: Math.min(delay, 0.45) }}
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
      className="relative mx-auto flex h-12 w-12 items-center justify-center"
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
 * Replicated from After Effects tutorial HsRGiC1eVk8.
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
    const t = setTimeout(() => setSettled(true), 550);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-4 text-center">
      {/* Inline SVG Gooey Liquid Alpha-Choke Filter for AE Logo Morph */}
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
        transition={{ duration: 0.3 }}
        className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-300"
      >
        {setupLine || "Your year with AI"}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, letterSpacing: "-0.22em", scale: 0.86 }}
        animate={{ opacity: 1, letterSpacing: "-0.06em", scale: 1 }}
        transition={springFluid}
        style={!settled ? { filter: "url(#ae-gooey-morph)" } : undefined}
        className="select-none py-1"
      >
        <motion.span
          animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          className="inline-block bg-[linear-gradient(120deg,#A5B4FC_0%,#4ADE80_34%,#38BDF8_66%,#FB7185_100%)] bg-[length:220%_220%] bg-clip-text text-[clamp(4.4rem,16vw,6.2rem)] font-black italic leading-[0.88] text-transparent drop-shadow-[0_12px_32px_rgba(99,102,241,0.28)]"
        >
          2026
        </motion.span>
      </motion.div>

      <div className="space-y-1.5">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-white">
          AIWRAPPED
        </p>
        <p className="text-sm text-zinc-300">{subtitle}</p>
        {detail && <p className="font-mono text-xs text-indigo-300">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Escalating 4-Stage Color-Shifting Counter replicated from Spotify Wrapped 2026 screen recording:
 * Teal ("Good job") -> Periwinkle ("Bravo") -> Gold ("Wow wow wow") -> Coral ("Wait, how?")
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
      // Fast dramatic escalation with smooth landing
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
    <div className="space-y-3 text-center py-4">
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
        className="text-[clamp(3.1rem,13vw,4.5rem)] font-black tracking-[-0.04em] leading-none tabular-nums transition-colors duration-200"
        style={{ color: stage.color }}
      >
        {current.toLocaleString()}
      </div>

      <p className="text-sm font-semibold" style={{ color: stage.color }}>
        {unit}
      </p>

      <div className="pt-2 space-y-1">
        <p className="text-sm text-zinc-300">{subtitle}</p>
        {detail && <p className="font-mono text-xs text-zinc-400">{detail}</p>}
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
  report.provider_breakdown.slice(0, 5).forEach((p, idx) => {
    cards.push({
      rank: idx + 1,
      name: p.display_name || p.account_label,
      tier: p.tier.toUpperCase(),
      share: p.prompts_count > 0 ? `${p.prompts_count} prompts` : `${p.share_pct}% share`,
      role: p.surface === "coding_agent" ? "Coding Agent" : "AI Companion",
      backLine:
        idx === 0
          ? `Your #1 AI this year (${report.peak_month || "October"} peak).`
          : `Part of your ${report.club_name || "2026 stack"}.`,
      gradient: CARD_GRADIENTS[idx % CARD_GRADIENTS.length],
    });
  });

  if (cards.length < 3 && report.top_purposes) {
    report.top_purposes.slice(0, 5 - cards.length).forEach((purpose) => {
      cards.push({
        rank: cards.length + 1,
        name: purpose.label,
        tier: "TOPIC",
        share: `${purpose.pct}% focus`,
        role: "Top Use Case",
        backLine: `Signature phrase: "${report.top_phrases?.[0] || "make it simpler"}"`,
        gradient: CARD_GRADIENTS[cards.length % CARD_GRADIENTS.length],
      });
    });
  }

  if (cards.length === 0) {
    cards.push({
      rank: 1,
      name: report.top_provider || "ChatGPT",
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
      className="space-y-4 text-center py-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="space-y-0.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
          Your Top {cards.length} AI Pack · #{active.rank}
        </p>
        <p className="text-xs text-zinc-300">Tap card to flip</p>
      </div>

      {/* 3D Perspective Card */}
      <div className="mx-auto w-[236px] [perspective:1100px]">
        <motion.button
          type="button"
          onClick={() => {
            onInteract?.();
            setFlipped((f) => !f);
          }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={springFluid}
          className="relative h-[292px] w-full text-left [transform-style:preserve-3d] focus:outline-none"
          aria-label={`Flip trading card for ${active.name}`}
        >
          {/* Front Face */}
          <div
            style={{ backgroundImage: active.gradient }}
            className="absolute inset-0 flex overflow-hidden rounded-[22px] border border-white/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] [backface-visibility:hidden]"
          >
            {/* Subtle Holographic Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.22)_0%,transparent_42%,rgba(255,255,255,0.12)_100%)]"
            />

            <div className="relative z-10 flex flex-1 flex-col justify-between pr-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-black/35 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  #{active.rank}
                </span>
                <RotateCw className="h-3.5 w-3.5 text-white/75" />
              </div>

              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-white/80">
                  {active.role}
                </p>
                <h3 className="text-2xl font-black tracking-[-0.03em] leading-tight text-white">
                  {active.name}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-white/20 pt-3 font-mono text-[10px]">
                <div>
                  <span className="block text-white/65">STAT</span>
                  <span className="font-bold text-white">{active.share}</span>
                </div>
                <div>
                  <span className="block text-white/65">PLAN</span>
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
            className="absolute inset-0 flex flex-col justify-between rounded-[22px] border border-white/25 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] [backface-visibility:hidden]"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-white/80">
              <span>CARD #{active.rank}</span>
              <span>BACK VIEW</span>
            </div>

            <div className="space-y-2">
              <p className="text-lg font-bold tracking-tight text-white leading-snug">
                {active.backLine}
              </p>
              <p className="font-mono text-[11px] text-white/80">
                Golden hour: {report.peak_window || "11:15 PM"}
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
