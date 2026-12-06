"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, MessageSquareText, Terminal, Users } from "lucide-react";
import { springFluid, springSnappy } from "@/lib/motion";
import { ChromaShaderCanvas } from "./chroma-shader-canvas";

type PreviewMode = "everyday" | "technical";

const PREVIEW_DATA: Record<
  PreviewMode,
  {
    setupLine: string;
    archetype: string;
    tagline: string;
    primaryStatLabel: string;
    primaryStat: string;
    secondaryStat: string;
    providers: Array<{ id: string; name: string; purpose: string; share: number }>;
    footerNote: string;
  }
> = {
  everyday: {
    setupLine: "We looked at how you leaned on AI all year...",
    archetype: "The Curious Builder",
    tagline: "You used ChatGPT to learn and reason, Claude to write code, and Gemini to research.",
    primaryStatLabel: "Total conversations",
    primaryStat: "312",
    secondaryStat: "about 114 hrs saved",
    providers: [
      { id: "chatgpt", name: "ChatGPT", purpose: "Learning & Reasoning", share: 44 },
      { id: "claude", name: "Claude", purpose: "Coding & Writing", share: 31 },
      { id: "gemini", name: "Gemini", purpose: "Research & Notes", share: 16 },
      { id: "deepseek", name: "DeepSeek", purpose: "Math & Logic", share: 9 },
    ],
    footerNote: "Tap any AI above to preview its Chroma palette",
  },
  technical: {
    setupLine: "Your terminal never really slept in 2026...",
    archetype: "The Multi-Agent Builder",
    tagline: "ChatGPT for system design, Claude Code and Antigravity for shipping, Copilot in the editor.",
    primaryStatLabel: "Agent + chat threads",
    primaryStat: "892",
    secondaryStat: "64% Coding & Debugging",
    providers: [
      { id: "claude", name: "Claude Code", purpose: "Repo Refactors", share: 38 },
      { id: "gemini", name: "Antigravity", purpose: "Full-Stack Builds", share: 31 },
      { id: "chatgpt", name: "OpenAI Codex", purpose: "CLI Tasks", share: 19 },
      { id: "deepseek", name: "Copilot", purpose: "Inline Completions", share: 12 },
    ],
    footerNote: "All coding sessions tracked privately on device",
  },
};

export function HeroWrappedStage() {
  const [mode, setMode] = useState<PreviewMode>("everyday");
  const [activePalette, setActivePalette] = useState<string>("claude");
  const data = PREVIEW_DATA[mode];

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#121216] p-5 sm:p-7 text-white shadow-[0_28px_90px_rgba(0,0,0,0.65)]">
      {/* Live WebGL Chroma Shader matching the 9:16 Story Player */}
      <ChromaShaderCanvas provider={activePalette} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(10,10,13,0.52)_0%,rgba(10,10,13,0.86)_100%)]"
      />

      <div className="relative z-10">
        {/* Story Progress Bars */}
        <div className="flex gap-1.5 mb-4">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`h-1 flex-1 rounded-full ${
                idx === 0 ? "bg-white" : idx === 1 ? "bg-white/60" : "bg-white/20"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <span className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
            2026 AIwrapped · Live Story
          </span>

          <div className="relative inline-flex rounded-full border border-white/15 bg-black/35 p-1 backdrop-blur-md">
            {(["everyday", "technical"] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setActivePalette(tab === "everyday" ? "claude" : "gemini");
                  }}
                  className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "text-[#0A0A0D]" : "text-white/70 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-mode-pill"
                      transition={springFluid}
                      className="absolute inset-0 -z-10 rounded-full bg-white"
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={springSnappy}
            className="mt-6 space-y-6"
          >
            <div>
              <p className="text-xs font-medium text-white/75">{data.setupLine}</p>
              <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.06] text-white">
                {data.archetype}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/75 max-w-[52ch]">
                {data.tagline}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-white/15 py-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                  {data.primaryStatLabel}
                </p>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white">
                  {data.primaryStat}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                  Top insight
                </p>
                <p className="mt-1 font-mono text-lg sm:text-xl font-semibold tabular-nums text-amber-300">
                  {data.secondaryStat}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {data.providers.map((item) => {
                const isSelected = activePalette === item.id;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setActivePalette(item.id)}
                    onMouseEnter={() => setActivePalette(item.id)}
                    className={`block w-full rounded-xl p-2 -mx-2 text-left transition-colors ${
                      isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{item.name}</span>
                        <span className="font-mono text-[11px] text-white/60">{item.purpose}</span>
                      </div>
                      <span className="font-mono tabular-nums text-white/90">{item.share}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.share}%` }}
                        transition={springFluid}
                        className={`h-full rounded-full ${
                          isSelected ? "bg-amber-300" : "bg-[#E25436]"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-xs backdrop-blur-md">
              <div className="flex items-center gap-2 text-white/75">
                <MessageSquareText className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span className="font-mono text-[11px] truncate">{data.footerNote}</span>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60" />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
