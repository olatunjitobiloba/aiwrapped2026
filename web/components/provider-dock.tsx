"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";

const DOCK_ITEMS = [
  { id: "chatgpt", name: "ChatGPT", group: "Reasoning", source: "Quick Pick + Export", note: "Great for reasoning, learning, and brainstorming. Drop your conversations.json export in 1 click." },
  { id: "claude-free", name: "Claude Free", group: "Coding", source: "Quick Pick + Export", note: "Bring your Claude Free coding and writing chats into your 2026 AIwrapped." },
  { id: "claude-paid", name: "Claude Paid", group: "Coding", source: "Quick Pick + Export", note: "Import your full Claude Pro or Max chat history and see your top topics." },
  { id: "gemini", name: "Gemini", group: "Research", source: "Quick Pick + Export", note: "Include your Gemini research and everyday answers alongside your other AIs." },
  { id: "deepseek", name: "DeepSeek", group: "Logic", source: "Quick Pick + Export", note: "Include your DeepSeek math, logic, and coding chats alongside everything else." },
  { id: "claude-code", name: "Claude Code", group: "Agent", source: "Local CLI Logs", note: "Developer terminal sessions counted privately from local .jsonl logs." },
  { id: "codex", name: "OpenAI Codex", group: "Agent", source: "Local CLI Logs", note: "Track Codex coding runs and repository tasks alongside ChatGPT." },
  { id: "antigravity", name: "Antigravity + Copilot", group: "Agent", source: "IDE Logs", note: "Bring IDE agent sessions into your Dev & Agent AIwrapped." },
];

export function ProviderDock() {
  const [selectedId, setSelectedId] = useState(DOCK_ITEMS[0].id);
  const active = DOCK_ITEMS.find((d) => d.id === selectedId) ?? DOCK_ITEMS[0];

  return (
    <section className="border-t border-white/[0.12] py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
            Works with every AI you use
          </p>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-[-0.02em] text-white">
            All your AI services, one story deck
          </h2>
        </div>
        <p className="font-mono text-xs text-white/60">
          {active.name} · {active.source}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {DOCK_ITEMS.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              onMouseEnter={() => setSelectedId(item.id)}
              className={`relative rounded-xl border p-3 text-left backdrop-blur-md transition-colors ${
                isSelected
                  ? "border-amber-300/60 bg-white/[0.12] text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
                  : "border-white/[0.10] bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="dock-active-outline"
                  transition={springFluid}
                  className="absolute inset-0 rounded-xl ring-1 ring-amber-300/60 pointer-events-none"
                />
              )}
              <span className="block font-mono text-[10px] uppercase tracking-wider text-amber-300">
                {item.group}
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug">{item.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="text-white/90">{active.note}</span>
        <span className="font-mono text-[11px] text-white/55 shrink-0">
          Source: {active.source}
        </span>
      </div>
    </section>
  );
}
