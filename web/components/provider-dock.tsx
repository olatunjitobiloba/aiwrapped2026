"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";

const DOCK_ITEMS = [
  { id: "chatgpt", name: "ChatGPT", group: "Chat", note: "Paste our prompt in ChatGPT to pull your 2026 persona, top habits, and projects." },
  { id: "claude", name: "Claude", group: "Chat", note: "Works with Claude Free, Pro, or Max. Paste the prompt or upload a local export." },
  { id: "gemini", name: "Gemini", group: "Chat", note: "Paste the prompt into Gemini to include your research and daily chats." },
  { id: "deepseek", name: "DeepSeek", group: "Chat", note: "Bring your DeepSeek reasoning, math, and coding conversations into the same deck." },
  { id: "grok", name: "Grok", group: "Chat", note: "Paste the prompt into Grok and merge it with your other AIs." },
  { id: "claude-code", name: "Claude Code", group: "Agent", note: "Paste the prompt in Claude Code or drop local .jsonl session logs." },
  { id: "codex", name: "OpenAI Codex", group: "Agent", note: "Paste the prompt or drop local Codex logs for verified coding counts." },
  { id: "cursor", name: "Cursor & Antigravity", group: "Agent", note: "Works with any coding assistant or IDE agent through the exact same prompt." },
];

export function ProviderDock() {
  const [selectedId, setSelectedId] = useState(DOCK_ITEMS[0].id);
  const active = DOCK_ITEMS.find((d) => d.id === selectedId) ?? DOCK_ITEMS[0];

  return (
    <section className="border-t border-white/[0.08] py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            One prompt · Every platform
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-[-0.025em] text-white">
            Works with any AI you talk to
          </h2>
        </div>
        <p className="text-xs text-zinc-400 max-w-md">{active.note}</p>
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
                  ? "border-white/25 bg-white/[0.08] text-white"
                  : "border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="dock-active-outline"
                  transition={springFluid}
                  className="absolute inset-0 rounded-xl ring-1 ring-white/30 pointer-events-none"
                />
              )}
              <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                {item.group}
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug">{item.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
