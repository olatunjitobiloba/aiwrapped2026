"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, MessageSquareText, Terminal, Users } from "lucide-react";
import { springFluid, springSnappy } from "@/lib/motion";

type PreviewMode = "everyday" | "technical";

const PREVIEW_DATA: Record<
  PreviewMode,
  {
    archetype: string;
    tagline: string;
    primaryStatLabel: string;
    primaryStat: string;
    secondaryStat: string;
    providers: Array<{ name: string; purpose: string; share: number }>;
    footerNote: string;
  }
> = {
  everyday: {
    archetype: "The Curious Builder",
    tagline: "You used ChatGPT to learn and reason, Claude to write code, and Gemini to research.",
    primaryStatLabel: "Total conversations",
    primaryStat: "312",
    secondaryStat: "~114 hrs saved",
    providers: [
      { name: "ChatGPT", purpose: "Learning & Reasoning", share: 44 },
      { name: "Claude", purpose: "Coding & Writing (Free + Paid)", share: 31 },
      { name: "Gemini", purpose: "Research & Gmail", share: 16 },
      { name: "DeepSeek", purpose: "Math & Logic", share: 9 },
    ],
    footerNote: "312 conversations grouped by topic from 1 Gmail",
  },
  technical: {
    archetype: "The Multi-Agent Builder",
    tagline: "ChatGPT for system design, Claude Code and Antigravity for shipping, Copilot in the editor.",
    primaryStatLabel: "Agent + chat threads",
    primaryStat: "892",
    secondaryStat: "64% Coding & Debugging",
    providers: [
      { name: "Claude Code", purpose: "Repo Refactors", share: 38 },
      { name: "Antigravity", purpose: "Full-Stack Builds", share: 31 },
      { name: "OpenAI Codex", purpose: "CLI Tasks", share: 19 },
      { name: "Copilot", purpose: "Inline Completions", share: 12 },
    ],
    footerNote: "All coding sessions tracked in one place",
  },
};

export function HeroWrappedStage() {
  const [mode, setMode] = useState<PreviewMode>("everyday");
  const data = PREVIEW_DATA[mode];

  return (
    <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-7 shadow-[0_20px_60px_rgba(20,20,22,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE6] pb-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#6A6A6F]">
            2026 AIwrapped · Preview
          </span>
        </div>

        <div className="relative inline-flex rounded-full border border-[#E6E2DA] bg-[#F7F4EE] p-1">
          {(["everyday", "technical"] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? "text-white" : "text-[#6A6A6F] hover:text-[#141416]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-mode-pill"
                    transition={springFluid}
                    className="absolute inset-0 -z-10 rounded-full bg-[#141416]"
                  />
                )}
                {tab === "everyday" ? (
                  <Users className="h-3.5 w-3.5" />
                ) : (
                  <Terminal className="h-3.5 w-3.5" />
                )}
                {tab === "everyday" ? "Everyday" : "Dev & Agent"}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={springSnappy}
          className="mt-6 space-y-6"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#E25436]">
              Your AI Archetype
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#141416]">
              {data.archetype}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6A6A6F] max-w-[52ch]">
              {data.tagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-[#EFECE6] py-4">
            <div>
              <p className="text-xs text-[#6A6A6F]">{data.primaryStatLabel}</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#141416]">
                {data.primaryStat}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A6A6F]">Top insight</p>
              <p className="mt-1 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#141416]">
                {data.secondaryStat}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {data.providers.map((item) => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#141416]">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#6A6A6F]">{item.purpose}</span>
                  </div>
                  <span className="font-mono tabular-nums text-[#141416]">{item.share}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.share}%` }}
                    transition={springFluid}
                    className="h-full rounded-full bg-[#E25436]"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#F7F4EE] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#6A6A6F]">
              <MessageSquareText className="h-3.5 w-3.5 text-[#E25436]" />
              <span className="font-mono text-[11px] truncate">{data.footerNote}</span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#6A6A6F]" />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
