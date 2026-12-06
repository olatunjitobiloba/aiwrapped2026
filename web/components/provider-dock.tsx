"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";

const DOCK_ITEMS = [
  { id: "claude-free", name: "Claude Free", group: "Chat", budget: "6k compact", note: "Compacts low-priority capsules so you stretch your daily limit." },
  { id: "claude-paid", name: "Claude Paid", group: "Chat", budget: "120k full", note: "Full-fidelity memory capsules and long-context handoffs." },
  { id: "chatgpt", name: "ChatGPT", group: "Chat", budget: "8k / 64k", note: "Syncs custom instructions and active project context cleanly." },
  { id: "gemini", name: "Gemini", group: "Chat", budget: "32k / 128k", note: "Ideal overflow partner when Claude Free hits a message cap." },
  { id: "deepseek", name: "DeepSeek", group: "Chat", budget: "32k / 64k", note: "Fast reasoning handoffs with portable persona and rules." },
  { id: "claude-code", name: "Claude Code", group: "Agent", budget: "CLAUDE.md", note: "Compiles canonical workspace rules into CLAUDE.md." },
  { id: "codex", name: "OpenAI Codex", group: "Agent", budget: "AGENTS.md", note: "Generates universal AGENTS.md instructions without drift." },
  { id: "antigravity", name: "Antigravity + Copilot", group: "Agent", budget: "GEMINI.md", note: "Exports GEMINI.md and .github/copilot-instructions.md together." },
];

export function ProviderDock() {
  const [selectedId, setSelectedId] = useState(DOCK_ITEMS[0].id);
  const active = DOCK_ITEMS.find((d) => d.id === selectedId) ?? DOCK_ITEMS[0];

  return (
    <section className="border-t border-white/[0.08] py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF5436]">
            Interactive sync dock · 8 surfaces
          </p>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-white">
            Select any AI account or coding agent
          </h2>
        </div>
        <p className="font-mono text-xs text-[#8E8E98]">
          {active.name} · {active.budget}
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
              className={`relative rounded-xl border p-3 text-left transition-colors ${
                isSelected
                  ? "border-[#FF5436]/50 bg-[#121216] text-white"
                  : "border-white/[0.07] bg-[#0B0D15] text-[#8E8E98] hover:text-white"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="dock-active-outline"
                  transition={springFluid}
                  className="absolute inset-0 rounded-xl ring-1 ring-[#FF5436]/60 pointer-events-none"
                />
              )}
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#FF5436]">
                {item.group}
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug">{item.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#0B0D15] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="text-[#F4F4F6]">{active.note}</span>
        <span className="font-mono text-[11px] text-[#8E8E98] shrink-0">
          Target format: {active.budget}
        </span>
      </div>
    </section>
  );
}
