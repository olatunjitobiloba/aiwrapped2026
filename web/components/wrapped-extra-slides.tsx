"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Copy, Share2, Sparkles, Trophy, Users } from "lucide-react";
import { springFluid } from "@/lib/motion";
import type { LifeCategoryShowcase, WrappedReportPayload } from "@/lib/types";
import {
  buildFriendChallengeUrl,
  decodeFriendChallengeParam,
  scoreFriendChemistry,
} from "@/lib/invite-challenge";
import {
  renderChallengeInvitePngBlob,
  type StoryThemeId,
} from "@/lib/share-slide-renderer";
import { AIReceiptCard } from "./ai-receipt-card";
import { CreatorCredits } from "./creator-credits";
import { AITimelineChart } from "./wrapped-motion-layers";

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

      <div className="space-y-1.5 px-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Everyone Using AI in 2026
        </p>
        <div className="text-[clamp(1.7rem,6.8vw,2.2rem)] font-black tracking-[-0.03em] tabular-nums text-white">
          {globalCount.toLocaleString()}
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed max-w-[30ch] mx-auto">
          People asked AI 309M+ questions around the world this year.{" "}
          <span className="font-semibold text-white">{userTurns.toLocaleString()}</span> of them were yours.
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
        <p className="text-xs font-medium text-zinc-300">Remember our very first chat of the year?</p>
        <h3 className="text-xl font-bold tracking-tight text-white line-clamp-2 px-2">
          {firstTopic}
        </h3>
        <p className="font-mono text-[11px] text-indigo-300">
          {peakMonth && peakMonth !== "Full Year"
            ? `That sparked a whole year ending in ${peakMonth}`
            : "You & your AI before 2026 got chaotic"}
        </p>
      </div>
    </div>
  );
}

/**
 * Global Percentile & Mastery Score bragging-rights slide.
 */
export function GlobalRankSlide({
  percentile,
  score,
  topCategoryRank,
  badge,
  totalMessages,
}: {
  percentile: string;
  score: number;
  topCategoryRank: string;
  badge?: string;
  totalMessages: number;
}) {
  return (
    <div className="space-y-4 text-center py-1 px-1">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 font-mono text-[10px] font-bold tracking-widest text-emerald-300">
          <Trophy className="h-3 w-3" />
          {badge || "HOW ACTIVE YOU WERE"}
        </span>
        <p className="text-xs font-medium text-zinc-300">
          Based on {totalMessages.toLocaleString()} messages in 2026
        </p>
      </div>

      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={springFluid}
        className="space-y-1"
      >
        <div className="bg-[linear-gradient(120deg,#34D399_0%,#A5B4FC_55%,#38BDF8_100%)] bg-clip-text text-[clamp(3.1rem,13vw,4.3rem)] font-black tracking-[-0.04em] leading-none text-transparent">
          {percentile}
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
          of AI users worldwide
        </p>
      </motion.div>

      <div className="mx-auto max-w-[260px] rounded-2xl border border-white/15 bg-black/45 px-4 py-3 backdrop-blur-md space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            Activity Score
          </span>
          <span className="font-mono text-sm font-black text-white tabular-nums">
            {score} / 100
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(20, score))}%` }}
            transition={{ ...springFluid, delay: 0.15 }}
            className="h-full rounded-full bg-[linear-gradient(90deg,#34D399,#6366F1)]"
          />
        </div>
        <p className="text-[11px] font-medium text-indigo-200 line-clamp-1">
          {topCategoryRank}
        </p>
      </div>
    </div>
  );
}

/**
 * Slide 12: Interactive Panoramic "Thinking Sanctuary" room with 3 discoverable zones (Window, Desk, Shelf).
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
  // zone: 0 = Window (left), 1 = Desk (center), 2 = Shelf (right)
  const [zone, setZone] = useState(1);
  const [dragOffset, setDragOffset] = useState(0);
  const startXRef = useRef(0);
  const draggingRef = useRef(false);

  const zones = [
    { label: "Window", offsetPct: 0 },
    { label: "Desk", offsetPct: -33.33 },
    { label: "Shelf", offsetPct: -66.66 },
  ];

  function stepZone(delta: number) {
    setZone((prev) => Math.max(0, Math.min(2, prev + delta)));
  }

  return (
    <div
      className="w-full max-w-full min-w-0 overflow-hidden space-y-3 text-center px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        draggingRef.current = true;
        startXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        e.stopPropagation();
        const delta = Math.max(-90, Math.min(90, e.clientX - startXRef.current));
        setDragOffset(delta);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (draggingRef.current) {
          if (dragOffset > 32) stepZone(-1);
          else if (dragOffset < -32) stepZone(1);
        }
        draggingRef.current = false;
        setDragOffset(0);
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
        setDragOffset(0);
      }}
    >
      <div className="space-y-0.5 min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          Where You Locked In
        </p>
        <h3 className="text-lg font-bold tracking-tight text-white line-clamp-1">{place}</h3>
      </div>

      {/* 3-Zone Panoramic Scene contained absolutely so mobile width never blows out */}
      <div className="relative mx-auto h-44 w-full max-w-[330px] min-w-0 overflow-hidden [contain:layout_paint] rounded-2xl border border-white/20 bg-[linear-gradient(180deg,#161938_0%,#0B1020_68%,#08090C_100%)] shadow-inner select-none">
        <motion.div
          animate={{
            x: `calc(${zones[zone].offsetPct}% + ${dragOffset * 0.4}px)`,
          }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
          className="absolute inset-y-0 left-0 flex h-full w-[300%] items-end"
        >
          {/* Zone 1: Window Skyline */}
          <div className="relative flex h-full w-1/3 flex-col items-center justify-between p-4 border-r border-white/10">
            <div className="flex w-full items-center justify-between font-mono text-[9px] text-indigo-200/80">
              <span>OUTSIDE VIEW</span>
              <span>{time}</span>
            </div>
            <div className="relative h-24 w-36 overflow-hidden rounded-t-2xl border border-indigo-300/30 bg-[linear-gradient(180deg,#090D24_0%,#1E2959_100%)] p-2">
              <span className="absolute right-4 top-3 h-4 w-4 rounded-full bg-amber-100/90 shadow-[0_0_16px_#FEF3C7]" />
              <span className="absolute left-5 top-4 h-1 w-1 rounded-full bg-white/80" />
              <span className="absolute left-14 top-7 h-1 w-1 rounded-full bg-white/70" />
              <div className="absolute inset-x-2 bottom-0 flex items-end justify-around">
                <div className="h-10 w-5 bg-slate-950/90" />
                <div className="h-14 w-6 bg-slate-900/95" />
                <div className="h-8 w-5 bg-slate-950/90" />
                <div className="h-12 w-6 bg-slate-900/95" />
              </div>
            </div>
            <span className="font-mono text-[10px] text-zinc-300">Quiet night skyline</span>
          </div>

          {/* Zone 2: Center Desk Setup */}
          <div className="relative flex h-full w-1/3 flex-col items-center justify-end p-4 border-r border-white/10">
            <div className="absolute top-2.5 inset-x-4 flex justify-between font-mono text-[9px] text-amber-200/85">
              <span>FOCUS DESK</span>
              <span>DEEP WORK</span>
            </div>
            <span className="mb-1 h-7 w-7 rounded-full bg-amber-300/60 blur-md" />
            <div className="flex items-end gap-3">
              <div className="flex h-16 w-28 flex-col justify-between rounded-t-lg border border-indigo-300/35 bg-[#121629] p-2 shadow-[0_0_20px_rgba(99,102,241,0.28)]">
                <div className="h-1.5 w-14 rounded-full bg-indigo-400/80" />
                <div className="h-1.5 w-20 rounded-full bg-emerald-400/75" />
                <div className="h-1.5 w-10 rounded-full bg-white/50" />
              </div>
              <div className="flex flex-col items-center">
                <div className="h-2 w-3 rounded-full bg-white/25 blur-[2px] mb-1" />
                <div className="h-6 w-5 rounded-b-md border border-amber-200/40 bg-amber-100/15" />
              </div>
            </div>
            <div className="h-2 w-44 rounded-full bg-white/20 mt-1" />
          </div>

          {/* Zone 3: Trophy & Streak Shelf */}
          <div className="relative flex h-full w-1/3 flex-col items-center justify-between p-4">
            <div className="flex w-full items-center justify-between font-mono text-[9px] text-emerald-300/85">
              <span>ARCHIVE SHELF</span>
              <span>2026 LOGS</span>
            </div>
            <div className="flex items-end justify-center gap-3">
              <div className="flex h-14 w-11 flex-col items-center justify-center rounded-md border border-emerald-400/35 bg-emerald-500/15 p-1">
                <Trophy className="h-4 w-4 text-emerald-300" />
                <span className="mt-1 font-mono text-[8px] text-white">TOP AI</span>
              </div>
              <div className="h-16 w-4 rounded-sm border border-indigo-300/30 bg-indigo-500/25" />
              <div className="h-12 w-4 rounded-sm border border-rose-300/30 bg-rose-500/25" />
              <div className="h-14 w-4 rounded-sm border border-amber-300/30 bg-amber-500/25" />
            </div>
            <span className="font-mono text-[10px] text-zinc-300">Built stack by stack</span>
          </div>
        </motion.div>

        {/* Left / Right Look Around Controls */}
        <button
          type="button"
          onClick={() => stepZone(-1)}
          disabled={zone === 0}
          aria-label="Look left"
          className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white disabled:opacity-30 hover:bg-black/80"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => stepZone(1)}
          disabled={zone === 2}
          aria-label="Look right"
          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white disabled:opacity-30 hover:bg-black/80"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        {/* Bottom 3-Zone Switcher Pills */}
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
          {zones.map((z, idx) => (
            <button
              key={z.label}
              type="button"
              onClick={() => setZone(idx)}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] transition-colors ${
                zone === idx
                  ? "bg-white text-[#0D0D0F] font-bold"
                  : "bg-black/60 text-white/75 hover:text-white"
              }`}
            >
              {z.label}
            </button>
          ))}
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
export function WrappedPartySlide({
  report,
  shaderCanvas,
  storyTheme = "auto",
  onOpenArchive,
}: {
  report: WrappedReportPayload;
  shaderCanvas?: HTMLCanvasElement | null;
  storyTheme?: StoryThemeId;
  onOpenArchive?: () => void;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const [friendText, setFriendText] = useState("");
  const [matchPct, setMatchPct] = useState<number | null>(null);

  const challengeUrl = buildFriendChallengeUrl(report);

  async function handleShareInviteCard() {
    if (sharingCard) return;
    setSharingCard(true);
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
      }
      const blob = await renderChallengeInvitePngBlob({
        report,
        shaderCanvas: shaderCanvas ?? null,
        themeId: storyTheme,
      });
      if (!blob) return;

      const fileName = "ai-wrapped-2026-challenge.png";
      const file = new File([blob], fileName, { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[]; url?: string; text?: string; title?: string }) => boolean;
      };
      const shareText = `Compare your 2026 AI-Wrapped with mine & make yours: ${challengeUrl}`;

      if (
        typeof nav.share === "function" &&
        nav.canShare?.({ files: [file], url: challengeUrl, text: shareText })
      ) {
        await nav.share({
          title: "Compare our 2026 AI-Wrapped!",
          text: shareText,
          url: challengeUrl,
          files: [file],
        });
      } else if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: "Compare our 2026 AI-Wrapped!",
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = fileName;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      // User cancelled share sheet
    } finally {
      setSharingCard(false);
    }
  }

  function handleCompare() {
    const clean = friendText.trim();
    if (!clean) return;

    // Support pasting either a friend's shared ?friend=... URL or plain summary text
    try {
      if (clean.includes("friend=")) {
        const parsedUrl = new URL(clean.startsWith("http") ? clean : `https://x.com/${clean}`);
        const decoded = decodeFriendChallengeParam(parsedUrl.searchParams.get("friend"));
        const score = decoded ? scoreFriendChemistry(decoded, report) : null;
        if (score !== null) {
          setMatchPct(score);
          return;
        }
      }
    } catch {
      // Fall back to text comparison below
    }

    const lower = clean.toLowerCase();
    const myCats = (report.life_categories ?? []).map((c) => c.name.toLowerCase());
    let hits = 0;
    for (const c of myCats) {
      if (lower.includes(c.split(" ")[0])) hits += 1;
    }
    const base = 58 + hits * 11 + (lower.length % 17);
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
          FRIEND CHALLENGE
        </span>
        <h3 className="text-xl font-bold tracking-tight text-white">
          Compare with a friend
        </h3>
        <p className="text-xs text-zinc-300 line-clamp-2">
          Share your invite card &amp; link so a friend can view yours and create their own.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          disabled={sharingCard}
          onClick={() => void handleShareInviteCard()}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 disabled:opacity-60"
        >
          <Share2 className="h-3.5 w-3.5" />
          {sharingCard ? "Saving Card..." : "Share Challenge Card"}
        </button>

        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(challengeUrl);
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2200);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
        >
          {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedLink ? "Link copied!" : "Copy link"}
        </button>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={friendText}
            onChange={(e) => setFriendText(e.target.value)}
            placeholder="Paste friend's challenge link..."
            className="flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-[16px] md:text-xs text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none"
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
            {matchPct}% AI Match
          </motion.div>
        )}
      </div>

      {onOpenArchive && (
        <div className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 flex items-center justify-between gap-2 text-left">
          <span className="text-[11px] text-zinc-300">
            Want to see everything you asked this year?
          </span>
          <button
            type="button"
            onClick={onOpenArchive}
            className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold text-white hover:bg-white hover:text-[#0D0D0F] transition-colors"
          >
            Open full archive
          </button>
        </div>
      )}

      <CreatorCredits compact />
    </div>
  );
}

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * In-Card 2026 AI Timeline & Top Weighted AIs with interactive month drill-down.
 */
export function TimelineCardSlide({
  report,
  onOpenArchive,
}: {
  report: WrappedReportPayload;
  onOpenArchive?: () => void;
}) {
  const counts = report.monthly_activity ?? [1, 2, 3, 2, 4, 3, 5, 4, 6, 8, 7, 5];
  const topAIs = report.provider_breakdown.slice(0, 3);

  let defaultPeak = 9;
  let maxVal = -1;
  counts.forEach((v, idx) => {
    if (v > maxVal) {
      maxVal = v;
      defaultPeak = idx;
    }
  });
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(defaultPeak);
  const selectedLabel = MONTH_LABELS[selectedMonthIdx] || "Oct";

  const eraForMonth = report.seasonal_eras?.[Math.floor(selectedMonthIdx / 3)];
  const matchedSlot = eraForMonth?.month_breakdown?.find(
    (m) => m.month.toLowerCase() === selectedLabel.toLowerCase()
  );
  const monthFocus =
    matchedSlot?.topic ||
    eraForMonth?.headline_category ||
    report.life_categories?.[selectedMonthIdx % Math.max(1, report.life_categories?.length ?? 1)]
      ?.name ||
    "Regular AI chats";

  return (
    <div
      className="space-y-2.5 text-left px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-indigo-300">
          2026 AI TIMELINE
        </p>
        <h3 className="text-xl font-black tracking-tight text-white">
          Which month did you lock in?
        </h3>
      </div>

      <AITimelineChart
        counts={counts}
        peakMonth={report.peak_month}
        selectedIdx={selectedMonthIdx}
        onSelectMonth={setSelectedMonthIdx}
      />

      <div className="rounded-xl border border-white/15 bg-black/45 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <span className="font-mono text-[9px] uppercase text-emerald-300">
            {selectedLabel} Focus
          </span>
          <p className="font-semibold text-white truncate">{monthFocus}</p>
        </div>
        {onOpenArchive && (
          <button
            type="button"
            onClick={onOpenArchive}
            className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-white hover:bg-white hover:text-[#0D0D0F] transition-colors"
          >
            See more
          </button>
        )}
      </div>

      {topAIs.length > 0 && (
        <div className="rounded-2xl border border-white/15 bg-black/40 p-3 space-y-2">
          <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
            Your Top AIs · Ranked
          </p>
          {topAIs.map((ai, i) => (
            <div key={`${ai.provider}-${i}`} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-white truncate">
                  {i + 1}. {ai.display_name}
                </span>
                <span className="font-mono font-semibold text-indigo-300 shrink-0">
                  {ai.share_pct}%
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  style={{ width: `${Math.max(8, Math.min(100, ai.share_pct))}%` }}
                  className="h-full rounded-full bg-[linear-gradient(90deg,#6366F1,#34D399)]"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * In-Card Full Categories & Highlights Browser (scrollable internally inside the 9:16 card).
 */
export function AllCategoriesCardSlide({
  categories = [],
}: {
  categories?: LifeCategoryShowcase[];
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeCats = categories.slice(0, 15);
  const active = safeCats[Math.min(selectedIdx, Math.max(0, safeCats.length - 1))];

  if (!active) return null;

  return (
    <div
      className="space-y-2.5 text-left px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300">
          FULL ARCHIVE · {safeCats.length} CATEGORIES
        </p>
        <h3 className="text-lg font-black tracking-tight text-white">
          Tap any category below
        </h3>
      </div>

      {/* Category Pills Row */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 overscroll-contain">
        {safeCats.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              idx === selectedIdx
                ? "bg-white text-[#0D0D0F]"
                : "border border-white/15 bg-black/45 text-zinc-300 hover:text-white"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Internally Scrollable Highlights Box */}
      <div className="max-h-[235px] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-black/50 p-3.5 space-y-2">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="text-xs font-bold text-white truncate">{active.name}</span>
          <span className="font-mono text-[11px] text-emerald-300 shrink-0">
            {active.share_pct}%
          </span>
        </div>
        <ol className="space-y-1.5">
          {active.highlights.map((h, i) => (
            <li key={`${active.id}-${i}`} className="flex items-start gap-2 text-xs text-zinc-200">
              <span className="font-mono text-[10px] text-zinc-500 pt-0.5 shrink-0">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="leading-snug break-words">{h}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * In-Card Downloadable Thermal AI Receipt (Themeable + Download button right inside the card).
 */
export function ReceiptCardSlide({ report }: { report: WrappedReportPayload }) {
  return (
    <div
      className="space-y-2 text-left px-1"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          PRINT THE RECEIPT
        </p>
        <h3 className="text-lg font-black tracking-tight text-white">
          Your 2026 AI Receipt
        </h3>
      </div>

      <div className="max-h-[360px] overflow-y-auto overscroll-contain pr-0.5 rounded-2xl">
        <AIReceiptCard report={report} />
      </div>
    </div>
  );
}

/**
 * Nostalgic & Playful "Remember When..." Throwback Slide built strictly from real user topics.
 */
export function ThrowbacksSlide({
  memories = [],
  sideQuest,
}: {
  memories?: string[];
  sideQuest?: string;
}) {
  const safeMemories = memories.slice(0, 3);
  return (
    <div className="space-y-3 text-left px-1">
      <div className="text-center space-y-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-indigo-300">
          2026 REWIND · TIME MACHINE
        </p>
        <h3 className="text-xl font-black tracking-tight text-white">
          Wait, remember THIS?
        </h3>
      </div>

      <div className="space-y-2">
        {safeMemories.map((mem, idx) => (
          <motion.div
            key={`${idx}-${mem}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springFluid, delay: 0.08 + idx * 0.08 }}
            className="rounded-2xl border border-white/15 bg-black/45 p-3 backdrop-blur-sm"
          >
            <p className="text-xs font-medium leading-snug text-zinc-100 break-words">
              &ldquo;{mem}&rdquo;
            </p>
          </motion.div>
        ))}
      </div>

      {sideQuest && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-center">
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
            Be honest... did you ever finish this?
          </p>
          <p className="text-xs font-semibold text-white truncate mt-0.5">
            {sideQuest}
          </p>
        </div>
      )}
    </div>
  );
}
