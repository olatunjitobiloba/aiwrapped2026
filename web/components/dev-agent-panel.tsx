"use client";

import { useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Terminal, Upload, Copy, Check, Cpu, Trash2 } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import type { AIAccount, ProviderId } from "@/lib/types";

interface DevAgentPanelProps {
  accounts: AIAccount[];
  onAddAgentAccount: (input: {
    provider: ProviderId;
    surface: "coding_agent";
    tier: "paid";
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
}

const AGENT_TOOLS: Array<{
  id: ProviderId;
  name: string;
  logPath: string;
  modelHint: string;
}> = [
  {
    id: "claude_code",
    name: "Claude Code",
    logPath: "~/.claude/projects/**/*.jsonl",
    modelHint: "Claude Sonnet / Opus",
  },
  {
    id: "codex",
    name: "OpenAI Codex",
    logPath: "~/.codex/sessions/**/*.jsonl",
    modelHint: "GPT-5 / Codex",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    logPath: "~/.gemini/antigravity/brain/**",
    modelHint: "Gemini 4 Neon / Hydrogen",
  },
  {
    id: "copilot",
    name: "GitHub Copilot",
    logPath: ".github/copilot-instructions.md",
    modelHint: "Copilot Workspace",
  },
];

export function DevAgentPanel({
  accounts,
  onAddAgentAccount,
  onDeleteAccount,
}: DevAgentPanelProps) {
  const [selectedAgent, setSelectedAgent] = useState<ProviderId>("claude_code");
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [logStatus, setLogStatus] = useState<string | null>(null);

  const agentMeta = AGENT_TOOLS.find((t) => t.id === selectedAgent) ?? AGENT_TOOLS[0];
  const agentAccounts = accounts.filter((a) => a.surface === "coding_agent");

  const scanCommand =
    selectedAgent === "claude_code"
      ? "ls ~/.claude/projects"
      : selectedAgent === "codex"
      ? "ls ~/.codex/sessions"
      : selectedAgent === "antigravity"
      ? "ls ~/.gemini/antigravity/brain"
      : "cat .github/copilot-instructions.md";

  async function handleCopyCommand() {
    await navigator.clipboard.writeText(scanCommand);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  }

  async function handleLogUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    let linesCount = 0;
    let totalChars = 0;
    for (const file of files.slice(0, 20)) {
      const text = await file.text();
      linesCount += text.split("\n").filter((l) => l.trim().length > 0).length;
      totalChars += text.length;
    }

    const estTokens = Math.max(1500, Math.round(totalChars / 4));
    const estPrompts = Math.max(files.length * 4, Math.round(linesCount / 3));

    await onAddAgentAccount({
      provider: selectedAgent,
      surface: "coding_agent",
      tier: "paid",
      account_label: `${agentMeta.name} (${files.length} log file${files.length > 1 ? "s" : ""})`,
      sessions_count: files.length,
      prompts_count: estPrompts,
      tokens_estimated: estTokens,
    });
    setLogStatus(
      `Parsed ${files.length} local session file(s): ~${estTokens.toLocaleString()} tokens.`
    );
    e.target.value = "";
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Local Agent Telemetry & Log Scanner */}
      <div className="lg:col-span-5 rounded-2xl border border-[#1E1E24] bg-[#141416] p-6 text-[#F4F4F6] space-y-5 h-fit">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#E25436]" />
            <h3 className="text-sm font-semibold tracking-tight text-white">
              Dev &amp; Coding Agent Telemetry
            </h3>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#E25436]">
            Local Logs
          </span>
        </div>

        <p className="text-xs text-[#9A9AA6] leading-relaxed">
          Connect your local coding agent logs from Claude Code, Codex, Antigravity, or Copilot to
          compute token volume, session counts, and model usage.
        </p>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
            Coding Agent
          </label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value as ProviderId)}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-white focus:border-[#E25436] focus:outline-none"
          >
            {AGENT_TOOLS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.modelHint})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0A0A0C] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[#9A9AA6]">
              Local path: {agentMeta.logPath}
            </span>
            <button
              type="button"
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#E25436] hover:text-[#ff664b]"
            >
              {copiedCmd ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedCmd ? "Copied" : "Copy cmd"}
            </button>
          </div>
          <code className="block font-mono text-xs text-emerald-300">{scanCommand}</code>
        </div>

        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-[#0A0A0C] p-5 text-center cursor-pointer hover:border-[#E25436] transition-colors">
          <Upload className="h-5 w-5 text-[#E25436]" />
          <span className="text-xs font-semibold text-white">
            Drop {agentMeta.name} .jsonl / .json session logs
          </span>
          <span className="font-mono text-[11px] text-[#9A9AA6]">
            Parsed locally in your browser
          </span>
          <input
            type="file"
            multiple
            accept=".jsonl,.json,.txt,.md"
            onChange={handleLogUpload}
            className="hidden"
          />
        </label>

        {logStatus && (
          <p className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 font-mono text-xs text-emerald-300">
            {logStatus}
          </p>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          onClick={() =>
            onAddAgentAccount({
              provider: selectedAgent,
              surface: "coding_agent",
              tier: "paid",
              account_label: `${agentMeta.name} (${agentMeta.modelHint})`,
              sessions_count: 42,
              prompts_count: 380,
              tokens_estimated: 340000,
            })
          }
          className="w-full rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
        >
          Add sample {agentMeta.name} telemetry
        </motion.button>
      </div>

      {/* Right: Connected Coding Agents & Token Readout */}
      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Agents</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141416]">
              {agentAccounts.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Sessions</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141416]">
              {agentAccounts.reduce((s, a) => s + a.sessions_count, 0)}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Est. Tokens</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#E25436]">
              {agentAccounts.reduce((s, a) => s + a.tokens_estimated, 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
          {agentAccounts.length === 0 ? (
            <div className="py-12 text-center">
              <Cpu className="h-6 w-6 text-[#6A6A6F] mx-auto" />
              <p className="mt-3 text-sm font-semibold text-[#141416]">
                No coding agent logs loaded yet
              </p>
              <p className="mt-1 text-xs text-[#6A6A6F]">
                Drop your Claude Code or Codex `.jsonl` session files on the left, or load sample
                telemetry.
              </p>
            </div>
          ) : (
            agentAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#141416]">
                      {acc.account_label}
                    </span>
                    <span className="rounded bg-[#141416] px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                      {acc.provider}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs tabular-nums text-[#6A6A6F]">
                    {acc.sessions_count} sessions · {acc.prompts_count} turns ·{" "}
                    {acc.tokens_estimated.toLocaleString()} tokens
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAccount(acc.id)}
                  className="inline-flex items-center gap-1 self-end sm:self-center rounded-full border border-[#E6E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#6A6A6F] hover:border-rose-300 hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
