"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";
import { BrandMark } from "./brand-logo";
import { ChromaShaderCanvas } from "./chroma-shader-canvas";

const HERO_PROVIDERS = [
  { id: "chatgpt", name: "ChatGPT", topic: "Reasoning & Learning", share: 42 },
  { id: "claude", name: "Claude & Claude Code", topic: "Coding & Writing", share: 33 },
  { id: "gemini", name: "Gemini & Antigravity", topic: "Research & Builds", share: 16 },
  { id: "deepseek", name: "DeepSeek & Others", topic: "Math & Logic", share: 9 },
];

export function HeroWrappedStage() {
  const [activePalette, setActivePalette] = useState<string>("default");

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/[0.10] bg-[#161618] p-6 sm:p-8 text-white">
      {/* Spotify Wrapped 2026 Edge-Framing Chroma Waves */}
      <ChromaShaderCanvas provider={activePalette} framing="edges" />

      <div className="relative z-10 space-y-6">
        {/* Top Segmented Progress Bars */}
        <div className="flex gap-1.5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`h-[3px] flex-1 rounded-full ${
                idx === 0 ? "bg-white" : idx === 1 ? "bg-white/55" : "bg-white/20"
              }`}
            />
          ))}
        </div>

        {/* Centered Editorial Reveal */}
        <div className="py-3 text-center space-y-2">
          <p className="text-xs font-medium text-zinc-300">
            We looked at how you leaned on AI all year
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em] leading-[1.05] text-white">
            The Midnight Architect
          </h2>
          <p className="font-mono text-xs text-zinc-400">
            312 chats · 114 hrs saved · Peak at 11:15 PM
          </p>
        </div>

        {/* Spotify-Style Ranked Hairline List */}
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {HERO_PROVIDERS.map((item, idx) => {
            const isSelected = activePalette === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePalette(item.id)}
                onMouseEnter={() => setActivePalette(item.id)}
                className={`flex w-full items-center justify-between py-3 px-2 text-left transition-colors ${
                  isSelected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-zinc-500 w-4">{idx + 1}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{item.topic}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:block h-1 w-16 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.share}%` }}
                      transition={springFluid}
                      className="h-full rounded-full bg-white"
                    />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-zinc-300">
                    {item.share}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <span>Tap any row to shift the Chroma waves</span>
          <span className="inline-flex items-center gap-1.5 text-white">
            <BrandMark size={16} />
            <span>aiwrapped2026.vercel.app</span>
          </span>
        </div>
      </div>
    </div>
  );
}
