"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";

const DOCK_ITEMS = [
  { id: "chatgpt", name: "ChatGPT", group: "Reasoning", source: "Gmail + Export", note: "Great for reasoning, learning, and brainstorming. Drop your conversations.json export in 1 click." },
  { id: "claude-free", name: "Claude Free", group: "Coding", source: "Gmail + Export", note: "Bring your Claude Free coding and writing chats into your 2026 AI Wrapped." },
  { id: "claude-paid", name: "Claude Paid", group: "Coding", source: "Gmail + Export", note: "Import your full Claude Pro or Max chat history and see your top topics." },
  { id: "gemini", name: "Gemini", group: "Research", source: "Google Account", note: "Connected through your Google account and Takeout export." },
  { id: "deepseek", name: "DeepSeek", group: "Logic", source: "Gmail + Export", note: "Include your DeepSeek math, logic, and coding chats alongside everything else." },
  { id: "claude-code", name: "Claude Code", group: "Agent", source: "CLI Logs", note: "Developer terminal sessions counted in your Dev & Agent Wrapped." },
  { id: "codex", name: "OpenAI Codex", group: "Agent", source: "CLI Logs", note: "Track Codex coding runs and repository tasks alongside ChatGPT." },
  { id: "antigravity", name: "Antigravity + Copilot", group: "Agent", source: "IDE Logs", note: "Bring IDE agent sessions into your technical AI Wrapped." },
];

export function ProviderDock() {
  const [selectedId, setSelectedId] = useState(DOCK_ITEMS[0].id);
  const active = DOCK_ITEMS.find((d) => d.id === selectedId) ?? DOCK_ITEMS[0];

  return (
    <section className="border-t border-[#E6E2DA] py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#E25436]">
            Add any AI tied to your Gmail
          </p>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#141416]">
            All your AI services, one conversation archive
          </h2>
        </div>
        <p className="font-mono text-xs text-[#6A6A6F]">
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
              className={`relative rounded-xl border p-3 text-left transition-colors ${
                isSelected
                  ? "border-[#E25436]/60 bg-white text-[#141416] shadow-xs"
                  : "border-[#E6E2DA] bg-[#F7F4EE] text-[#6A6A6F] hover:text-[#141416]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="dock-active-outline"
                  transition={springFluid}
                  className="absolute inset-0 rounded-xl ring-1 ring-[#E25436]/60 pointer-events-none"
                />
              )}
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#E25436]">
                {item.group}
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug">{item.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-[#E6E2DA] bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="text-[#141416]">{active.note}</span>
        <span className="font-mono text-[11px] text-[#6A6A6F] shrink-0">
          Source: {active.source}
        </span>
      </div>
    </section>
  );
}
