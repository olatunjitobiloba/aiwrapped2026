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
