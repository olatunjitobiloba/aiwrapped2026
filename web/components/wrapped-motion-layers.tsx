"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";

/**
 * Animates a numeric string (e.g. "95", "7.6", "14") from 0 to target on mount.
 * Preserves any prefix/suffix text around the first number.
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
    const duration = 650;
    const start = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      // Ease out cubic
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
 * Spotify-Wrapped-inspired concentric expanding rings reacting behind the active card.
 */
export function ConcentricRipples({ dark }: { dark: boolean }) {
  const ringColor = dark ? "border-amber-300/15" : "border-[#E25436]/15";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 sm:h-96 sm:w-96"
    >
      {[0, 1, 2].map((idx) => (
        <motion.span
          key={idx}
          initial={{ scale: 0.75, opacity: 0.5 }}
          animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.35, 0.12, 0.35] }}
          transition={{
            duration: 5 + idx * 1.4,
            repeat: Infinity,
            ease: "easeInOut",
            delay: idx * 0.6,
          }}
          className={`absolute inset-0 rounded-full border ${ringColor}`}
          style={{ margin: `${idx * 28}px` }}
        />
      ))}
    </div>
  );
}

/**
 * Reactive audio/rhythm bars inspired by Spotify Wrapped's beat-synced layers.
 */
export function RhythmBars({ dark }: { dark: boolean }) {
  const barColor = dark ? "bg-amber-300/30" : "bg-[#E25436]/25";
  const heights = [36, 72, 54, 90, 48, 82, 60, 40];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex items-end gap-1.5 h-12 opacity-80"
    >
      {heights.map((h, i) => (
        <motion.span
          key={i}
          animate={{ height: [`${h * 0.45}%`, `${h}%`, `${h * 0.55}%`] }}
          transition={{
            duration: 1.4 + (i % 3) * 0.35,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.1,
          }}
          className={`w-1.5 rounded-full ${barColor}`}
        />
      ))}
    </div>
  );
}

/**
 * Staggered kinetic word reveal that adapts cleanly to any headline length.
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
 * Reverse-engineered Spotify Wrapped Chroma Gradients + Turbulent Drift + Analog Grain.
 */
export function ChromaAuraBackdrop({ dark }: { dark: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          rotate: [0, 8, -4, 0],
          x: [0, 18, -12, 0],
          y: [0, -14, 10, 0],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -inset-24 rounded-full blur-3xl ${
          dark ? "opacity-45" : "opacity-15"
        }`}
        style={{
          background:
            "radial-gradient(circle at 28% 35%, #E25436 0%, #F59E0B 26%, #10B981 54%, #6366F1 78%, transparent 95%)",
        }}
      />
      <motion.div
        animate={{
          scale: [1.05, 0.96, 1.05],
          x: [0, -16, 12, 0],
          y: [0, 12, -10, 0],
        }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
        className={`absolute -bottom-24 -right-24 h-80 w-80 rounded-full blur-3xl ${
          dark ? "opacity-35" : "opacity-10"
        }`}
        style={{
          background:
            "radial-gradient(circle at 60% 60%, #34D399 0%, #3B82F6 45%, transparent 80%)",
        }}
      />
      <svg className="absolute inset-0 h-full w-full opacity-[0.07] mix-blend-overlay">
        <filter id="aiwrapped-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#aiwrapped-grain)" />
      </svg>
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
                isPeak ? "bg-[#E25436]" : val > 0 ? "bg-[#141416]" : "bg-[#E6E2DA]"
              }`}
            />
            <span className="font-mono text-[10px] text-[#6A6A6F]">
              {MONTH_LETTERS[idx]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
