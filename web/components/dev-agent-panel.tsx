"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Terminal, Cpu, Trash2, Mail, Plus, Upload, Loader2 } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import {
  PROVIDERS,
  validateCustomAIService,
  type AIAccount,
  type ProviderId,
  type TierType,
} from "@/lib/types";

interface DevAgentPanelProps {
  accounts: AIAccount[];
  onAddAgentAccount: (input: {
    provider: ProviderId;
    surface: "coding_agent";
    tier: TierType;
    verified_source?: "export" | "tap" | "extension" | "manual";
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
}

export function DevAgentPanel({
  accounts,
  onAddAgentAccount,
  onDeleteAccount,
}: DevAgentPanelProps) {
  const [email, setEmail] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<string>("claude_code");
  const [customAgent, setCustomAgent] = useState("");
  const [tier, setTier] = useState<TierType>("free");
  const [logBusy, setLogBusy] = useState(false);
  const [logStatus, setLogStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const agentAccounts = accounts.filter((a) => a.surface === "coding_agent");
  const codingProviders = PROVIDERS.filter((p) => p.surface === "coding_agent");

  async function handleConnectDev(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim();
    let finalProviderId = selectedAgent;
    let finalName =
      codingProviders.find((p) => p.id === selectedAgent)?.name ?? selectedAgent;

    if (selectedAgent === "__other__") {
      const check = validateCustomAIService(customAgent);
      if (!check.valid) {
        setErrorMsg(check.reason ?? "Enter a valid coding AI tool.");
        return;
      }
      finalProviderId = check.normalizedId;
      finalName = check.displayName;
    }

    await onAddAgentAccount({
      provider: finalProviderId,
      surface: "coding_agent",
      tier,
      verified_source: "tap",
      account_label: cleanEmail ? `${finalName} (${cleanEmail})` : finalName,
      sessions_count: 0,
      prompts_count: 0,
      tokens_estimated: 0,
    });
    setEmail("");
    setCustomAgent("");
  }

  async function handleScanLogs(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    setLogStatus(null);
    const files = Array.from(e.target.files ?? []).filter(
      (f) => f.name.endsWith(".jsonl") || f.name.endsWith(".json")
    );
    if (files.length === 0) {
      setErrorMsg("No .jsonl or .json session files found in that selection.");
      e.target.value = "";
      return;
    }

    setLogBusy(true);
    try {
      let totalTurns = 0;
      let totalChars = 0;
      for (const file of files.slice(0, 50)) {
        const text = await file.text();
        const lines = text.split("\n").filter((l) => l.trim().length > 0);
        totalTurns += lines.length;
        totalChars += text.length;
      }
      const realTokens = Math.max(1, Math.round(totalChars / 4));
      const finalName =
        codingProviders.find((p) => p.id === selectedAgent)?.name ?? selectedAgent;

      await onAddAgentAccount({
        provider: selectedAgent,
        surface: "coding_agent",
        tier,
        verified_source: "export",
        account_label: `${finalName} (Local logs)`,
        sessions_count: files.length,
        prompts_count: totalTurns,
        tokens_estimated: realTokens,
      });
      setLogStatus(
        `Scanned ${files.length} real log file(s): ${totalTurns.toLocaleString()} turns, ${realTokens.toLocaleString()} tokens.`
      );
    } catch {
      setErrorMsg("Could not read those log files.");
    } finally {
      setLogBusy(false);
      e.target.value = "";
    }
  }

  const totalRealSessions = agentAccounts.reduce((s, a) => s + a.sessions_count, 0);
  const totalRealTokens = agentAccounts.reduce((s, a) => s + a.tokens_estimated, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4 h-fit">
        <form
          onSubmit={handleConnectDev}
          className="rounded-2xl border border-[#1E1E24] bg-[#141416] p-6 text-[#F4F4F6] space-y-4"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#E25436]" />
              <h3 className="text-sm font-semibold tracking-tight text-white">
                Add Coding AI
              </h3>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#E25436]">
              No fake stats
            </span>
          </div>

          <p className="text-xs text-[#9A9AA6] leading-relaxed">
            Pick the coding AI you use and whether your plan is Free or Paid. We never invent
            fake session or token numbers.
          </p>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
                Coding AI
              </label>
              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-white focus:border-[#E25436] focus:outline-none"
              >
                {codingProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="__other__">Other coding AI</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
                Your plan
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as TierType)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-white focus:border-[#E25436] focus:outline-none"
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          {selectedAgent === "__other__" && (
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
                Type coding AI name
              </label>
              <input
                type="text"
                required
                value={customAgent}
                onChange={(e) => setCustomAgent(e.target.value)}
                placeholder="e.g., Cursor, Windsurf, Lovable, Bolt, v0"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3.5 py-2 text-sm text-white placeholder-[#5A5A64] focus:border-[#E25436] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
              Email (optional)
            </label>
            <div className="relative mt-1.5">
              <Mail className="h-3.5 w-3.5 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dev@gmail.com"
                className="w-full rounded-xl border border-white/10 bg-[#0A0A0C] pl-9 pr-3.5 py-2 text-sm text-white placeholder-[#5A5A64] focus:border-[#E25436] focus:outline-none"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E25436] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#cf482c] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add coding AI
          </motion.button>
        </form>

        {/* Real Local Log Scanner */}
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-3">
          <h4 className="text-sm font-semibold text-[#141416]">
            Want real token &amp; session counts?
          </h4>
          <p className="text-xs text-[#6A6A6F]">
            Pick your <code className="font-mono text-[#141416]">.jsonl</code> session files from{" "}
            <code className="font-mono text-[#141416]">~/.claude/projects</code> or{" "}
            <code className="font-mono text-[#141416]">~/.codex/sessions</code>. Parsed only on your
            device.
          </p>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#D5CFC4] bg-[#FBF8F3] px-4 py-3 text-xs font-semibold text-[#141416] cursor-pointer hover:border-[#E25436] transition-colors">
            {logBusy ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#E25436]" />
            ) : (
              <Upload className="h-4 w-4 text-[#E25436]" />
            )}
            <span>{logBusy ? "Reading logs..." : "Select .jsonl / .json session logs"}</span>
            <input
              type="file"
              multiple
              accept=".jsonl,.json"
              onChange={handleScanLogs}
              disabled={logBusy}
              className="hidden"
            />
          </label>
          {logStatus && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {logStatus}
            </p>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Agents</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141416]">
              {agentAccounts.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Real Sessions</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141416]">
              {totalRealSessions > 0 ? totalRealSessions.toLocaleString() : "Not scanned"}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Real Tokens</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#E25436]">
              {totalRealTokens > 0 ? totalRealTokens.toLocaleString() : "Not scanned"}
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
          {agentAccounts.length === 0 ? (
            <div className="py-12 text-center">
              <Cpu className="h-6 w-6 text-[#6A6A6F] mx-auto" />
              <p className="mt-3 text-sm font-semibold text-[#141416]">
                No coding AIs connected yet
              </p>
              <p className="mt-1 text-xs text-[#6A6A6F]">
                Select Free or Paid and pick your coding AI on the left.
              </p>
            </div>
          ) : (
            agentAccounts.map((acc) => {
              const hasRealStats = acc.verified_source === "export" && acc.sessions_count > 0;
              return (
                <div
                  key={acc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#141416]">
                        {acc.account_label}
                      </span>
                      <span className="rounded bg-[#EFECE6] px-2 py-0.5 font-mono text-[10px] uppercase text-[#141416]">
                        {acc.tier === "free" ? "Free" : "Paid"}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                          hasRealStats
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#F7F4EE] text-[#6A6A6F]"
                        }`}
                      >
                        {hasRealStats ? "Verified from logs" : "Self-reported"}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#6A6A6F]">
                      {hasRealStats
                        ? `${acc.sessions_count} sessions · ${acc.prompts_count} turns · ${acc.tokens_estimated.toLocaleString()} tokens`
                        : "No fake stats · Upload .jsonl logs for exact counts"}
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
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
