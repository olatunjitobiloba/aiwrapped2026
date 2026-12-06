"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Layers, Terminal, Users } from "lucide-react";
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
    providers: Array<{ name: string; tier: string; share: number }>;
    handoffSnippet: string;
  }
> = {
  everyday: {
    archetype: "The Tier-Hopping Tactician",
    tagline: "You stretched Claude Free to the limit, then handed off to Gemini and DeepSeek without losing context.",
    primaryStatLabel: "Prompts across 4 AIs",
    primaryStat: "1,428",
    secondaryStat: "~114 hrs saved",
    providers: [
      { name: "Claude", tier: "Free + Paid", share: 42 },
      { name: "ChatGPT", tier: "Plus", share: 27 },
      { name: "Gemini", tier: "Free", share: 19 },
      { name: "DeepSeek", tier: "Free", share: 12 },
    ],
    handoffSnippet: "Compacted to 1,180 tokens for Claude Free window",
  },
  technical: {
    archetype: "The Multi-Agent Conductor",
    tagline: "One canonical rulebook compiled across Claude Code, Codex, Antigravity, and GitHub Copilot.",
    primaryStatLabel: "Agent sessions synced",
    primaryStat: "892",
    secondaryStat: "4 config files in sync",
    providers: [
      { name: "Claude Code", tier: "CLAUDE.md", share: 38 },
      { name: "Antigravity", tier: "GEMINI.md", share: 31 },
      { name: "OpenAI Codex", tier: "AGENTS.md", share: 19 },
      { name: "Copilot", tier: ".github/copilot", share: 12 },
    ],
    handoffSnippet: "AGENTS.md -> CLAUDE.md + GEMINI.md + copilot-instructions.md",
  },
};

export function HeroWrappedStage() {
  const [mode, setMode] = useState<PreviewMode>("everyday");
  const data = PREVIEW_DATA[mode];

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      {/* Top Bar with Emil Kowalski layoutId Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#FF5436]" />
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#8E8E98]">
            2026 AI Wrapped · Live Preview
          </span>
        </div>

        <div className="relative inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
          {(["everyday", "technical"] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? "text-[#0A0A0C]" : "text-[#8E8E98] hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-mode-pill"
                    transition={springFluid}
                    className="absolute inset-0 -z-10 rounded-full bg-[#F4F4F6]"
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

      {/* Animated Card Stage */}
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
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF5436]">
              Your Archetype
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4F4F6]">
              {data.archetype}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8E8E98] max-w-[52ch]">
              {data.tagline}
            </p>
          </div>

          {/* Numeric Readout (Tabular Mono) */}
          <div className="grid grid-cols-2 gap-4 border-y border-white/[0.07] py-4">
            <div>
              <p className="text-xs text-[#8E8E98]">{data.primaryStatLabel}</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-white">
                {data.primaryStat}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8E8E98]">Impact &amp; Sync</p>
              <p className="mt-1 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#F4F4F6]">
                {data.secondaryStat}
              </p>
            </div>
          </div>

          {/* Provider Split Bars */}
          <div className="space-y-3">
            {data.providers.map((item) => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#F4F4F6]">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#8E8E98]">{item.tier}</span>
                  </div>
                  <span className="font-mono tabular-nums text-[#F4F4F6]">{item.share}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.share}%` }}
                    transition={springFluid}
                    className="h-full rounded-full bg-[#FF5436]"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Footer Sync Readout */}
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#8E8E98]">
              <Layers className="h-3.5 w-3.5 text-[#FF5436]" />
              <span className="font-mono text-[11px] truncate">{data.handoffSnippet}</span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#8E8E98]" />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
