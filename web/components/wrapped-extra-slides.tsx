"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Check, Copy, Sparkles, Users } from "lucide-react";
import { springFluid } from "@/lib/motion";
import type { WrappedReportPayload } from "@/lib/types";

/**
 * Slide 02: Rotating Chroma Globe + Live Global Conversations Pulse + Swipe Up Hint (contact_sheet_1 row 2).
 */
export function GlobePulseSlide({ userTurns }: { userTurns: number }) {
  const [globalCount, setGlobalCount] = useState(309_926_638);

  useEffect(() => {
    const timer = setInterval(() => {
      setGlobalCount((prev) => prev + Math.floor(17 + Math.random() * 29));
    }, 180);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-4 text-center py-1">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_30%_30%,#4ADE80_0%,#3B82F6_45%,#312E81_85%)] shadow-[0_0_44px_rgba(59,130,246,0.42)]"
      >
        <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full opacity-55">
          <circle cx="50" cy="50" r="46" fill="none" stroke="white" strokeWidth="1.2" />
          <ellipse cx="50" cy="50" rx="22" ry="46" fill="none" stroke="white" strokeWidth="1" />
          <ellipse cx="50" cy="50" rx="46" ry="18" fill="none" stroke="white" strokeWidth="1" />
          <line x1="4" y1="50" x2="96" y2="50" stroke="white" strokeWidth="1" />
        </svg>
      </motion.div>

      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Global AI Pulse · 2026
        </p>
        <div className="text-[clamp(1.7rem,6.8vw,2.2rem)] font-black tracking-[-0.03em] tabular-nums text-white">
          {globalCount.toLocaleString()}
        </div>
        <p className="text-xs text-zinc-300">
          questions &amp; messages sent worldwide, including your{" "}
          <span className="font-semibold text-white">{userTurns.toLocaleString()}</span>.
        </p>
      </div>

      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-[10px] text-zinc-300"
      >
        <ArrowUp className="h-3 w-3 text-emerald-300" />
        <span>Swipe up for more</span>
      </motion.div>
    </div>
  );
}

/**
 * Slide 03: Full-bleed to square framed cover zoom-out ("Let's start at the very beginning").
 */
export function FirstChatZoomSlide({
  firstTopic,
  firstCategory,
  peakMonth,
}: {
  firstTopic: string;
  firstCategory: string;
  peakMonth: string;
}) {
  return (
    <div className="space-y-4 text-center py-1">
      <motion.div
        initial={{ scale: 1.45, borderRadius: 28 }}
        animate={{ scale: 1, borderRadius: 18 }}
        transition={springFluid}
        className="mx-auto flex h-32 w-32 flex-col justify-between overflow-hidden border border-white/25 bg-[conic-gradient(from_140deg_at_50%_50%,#6366F1_0deg,#4ADE80_110deg,#FB7185_230deg,#38BDF8_360deg)] p-3.5 text-left shadow-[0_20px_54px_rgba(0,0,0,0.6)]"
      >
        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-white/85">
          CHAPTER 01
        </span>
        <span className="text-base font-black leading-tight tracking-tight text-white line-clamp-2">
          {firstCategory}
        </span>
      </motion.div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-zinc-300">Let&apos;s start at the very beginning</p>
        <h3 className="text-xl font-bold tracking-tight text-white line-clamp-2 px-2">
          {firstTopic}
        </h3>
        <p className="font-mono text-[11px] text-indigo-300">
          Building toward your {peakMonth} peak
        </p>
      </div>
    </div>
  );
}

/**
 * Slide 12: Interactive Horizontal Parallax "Thinking Place" inside the stadium ring (contact_sheet_3 row 2).
 */
export function ThinkingPlaceSlide({
  place,
  time,
  vibe,
}: {
  place: string;
  time: string;
  vibe: string;
}) {
  const [panX, setPanX] = useState(0);
  const startXRef = useRef(0);
  const draggingRef = useRef(false);

  return (
    <div
      className="space-y-3 text-center px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        draggingRef.current = true;
        startXRef.current = e.clientX - panX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        e.stopPropagation();
        const next = Math.max(-44, Math.min(44, e.clientX - startXRef.current));
        setPanX(next);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
    >
      <div className="space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Your Thinking Sanctuary
        </p>
        <h3 className="text-lg font-bold tracking-tight text-white line-clamp-1">{place}</h3>
      </div>

      {/* Horizontal Parallax Architectural Scene */}
      <div className="relative mx-auto h-40 w-full overflow-hidden rounded-2xl border border-white/20 bg-[linear-gradient(180deg,#1E1B4B_0%,#0F172A_60%,#09090B_100%)] shadow-inner">
        <motion.div
          animate={{ x: panX }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
          className="absolute inset-y-0 -left-16 -right-16 flex items-end justify-around pb-4"
        >
          {/* Warm Desk Lamps & Window Silhouettes */}
          <div className="h-24 w-16 rounded-t-xl border border-amber-200/20 bg-amber-300/10" />
          <div className="flex flex-col items-center gap-1">
            <span className="h-5 w-5 rounded-full bg-amber-200/80 blur-[6px]" />
            <div className="h-16 w-28 rounded-t-lg border border-white/20 bg-white/[0.08] p-2">
              <div className="h-1.5 w-12 rounded-full bg-indigo-300/60" />
              <div className="mt-1.5 h-1.5 w-20 rounded-full bg-emerald-300/50" />
            </div>
          </div>
          <div className="h-28 w-16 rounded-t-xl border border-indigo-200/20 bg-indigo-300/10" />
        </motion.div>

        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <span className="rounded-full bg-black/60 px-3 py-0.5 font-mono text-[10px] text-white/85 backdrop-blur-sm">
            &larr; Look around &rarr;
          </span>
        </div>
      </div>

      <p className="text-xs text-zinc-300 line-clamp-2">
        {time} · {vibe}
      </p>
    </div>
  );
}

/**
 * Slide 14: "Don't freak out, you have an AI twin" + 3-node Connection Graph + Thermal Globe Arc.
 */
export function AITwinGlobeSlide({
  city,
  country,
  trait,
  shared = [],
}: {
  city: string;
  country: string;
  trait: string;
  shared: string[];
}) {
  return (
    <div className="space-y-3 text-center px-1">
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-zinc-300">
          Your thinking twin is close to
        </p>
        <h3 className="text-2xl font-black tracking-tight text-white">
          {city}, {country}
        </h3>
        <p className="font-mono text-[11px] text-emerald-300 line-clamp-1">{trait}</p>
      </div>

      {/* 3-Node Circular "How you're connected" Graph */}
      <div className="relative mx-auto flex items-center justify-center gap-3 py-1">
        {shared.slice(0, 3).map((item, idx) => (
          <motion.div
            key={item}
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...springFluid, delay: idx * 0.08 }}
            className="flex flex-col items-center gap-1"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[linear-gradient(135deg,rgba(99,102,241,0.5),rgba(45,212,191,0.45))] font-mono text-[10px] font-bold text-white shadow-md">
              0{idx + 1}
            </div>
            <span className="max-w-[82px] truncate text-[10px] text-zinc-300">{item}</span>
          </motion.div>
        ))}
      </div>

      {/* Thermal Chroma Earth Hemisphere Arc */}
      <div className="relative mx-auto h-20 w-full overflow-hidden rounded-t-full border-t border-white/25 bg-[radial-gradient(circle_at_50%_115%,#FB7185_0%,#4ADE80_38%,#3B82F6_68%,#161618_95%)] opacity-90">
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-black/55 px-3 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
            Matched by shared 2026 habits
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 18: Play Wrapped Party (Compare Chemistry % with a Friend).
 */
export function WrappedPartySlide({ report }: { report: WrappedReportPayload }) {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [friendText, setFriendText] = useState("");
  const [matchPct, setMatchPct] = useState<number | null>(null);

  const inviteSnippet = `My 2026 AIwrapped: ${report.archetype} | Status: ${
    report.relationship_status?.title || "Open Relationship"
  } | Top: ${(report.life_categories ?? []).slice(0, 3).map((c) => c.name).join(", ")}`;

  function handleCompare() {
    const clean = friendText.trim().toLowerCase();
    if (!clean) return;
    const myCats = (report.life_categories ?? []).map((c) => c.name.toLowerCase());
    let hits = 0;
    for (const c of myCats) {
      if (clean.includes(c.split(" ")[0])) hits += 1;
    }
    const base = 58 + hits * 11 + (clean.length % 17);
    setMatchPct(Math.min(98, base));
  }

  return (
    <div
      className="space-y-3 text-center px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
          <Users className="h-3 w-3" />
          WRAPPED PARTY
        </span>
        <h3 className="text-xl font-bold tracking-tight text-white">
          Compare with a friend
        </h3>
        <p className="text-xs text-zinc-300 line-clamp-2">
          Copy your code or paste a friend&apos;s summary to score your AI match.
        </p>
      </div>

      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(inviteSnippet);
          setCopiedInvite(true);
          setTimeout(() => setCopiedInvite(false), 2000);
        }}
        className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200"
      >
        {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        {copiedInvite ? "Copied challenge!" : "Copy invite challenge"}
      </button>

      <div className="space-y-2 pt-1">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={friendText}
            onChange={(e) => setFriendText(e.target.value)}
            placeholder="Paste friend's AIwrapped line..."
            className="flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCompare}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Score
          </button>
        </div>

        {matchPct !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {matchPct}% AI Chemistry Match
          </motion.div>
        )}
      </div>
    </div>
  );
}
