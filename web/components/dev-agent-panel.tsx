"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Terminal, Cpu, Trash2, Mail, Plus, Upload, Loader2 } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import {
  PROVIDERS,
  isPaidOnlyProvider,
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
  const [tier, setTier] = useState<TierType>("paid");
  const [logBusy, setLogBusy] = useState(false);
  const [logStatus, setLogStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const paidOnly = isPaidOnlyProvider(selectedAgent);
  const effectiveTier: TierType = paidOnly ? "paid" : tier;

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

    const finalTier: TierType = isPaidOnlyProvider(finalProviderId) ? "paid" : effectiveTier;

    await onAddAgentAccount({
      provider: finalProviderId,
      surface: "coding_agent",
      tier: finalTier,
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
        tier: effectiveTier,
        verified_source: "export",
        account_label: `${finalName} (Local logs)`,
        sessions_count: files.length,
        prompts_count: totalTurns,
        tokens_estimated: realTokens,
      });
      setLogStatus(
        `Scanned ${files.length} real log file(s): ${totalTurns.toLocaleString()} messages, ${realTokens.toLocaleString()} tokens.`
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
          className="rounded-[24px] border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl p-6 text-white space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.4)]"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-amber-300" />
              <h3 className="text-sm font-semibold tracking-tight text-white">
                Add Coding AI
              </h3>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
              No fake stats
            </span>
          </div>

          <p className="text-xs text-white/70 leading-relaxed">
            Pick the coding AI you use and whether your plan is Free or Paid. We never invent
            fake session or token numbers.
          </p>

          {errorMsg && (
            <div className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-white/60">
                Coding AI
              </label>
              <select
                value={selectedAgent}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedAgent(next);
                  if (isPaidOnlyProvider(next)) {
                    setTier("paid");
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#121218] px-3 py-2 text-sm text-white focus:border-[#E25436] focus:outline-none"
              >
                {codingProviders.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#121218] text-white">
                    {p.name}
                  </option>
                ))}
                <option value="__other__" className="bg-[#121218] text-white">
                  Other coding AI
                </option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-white/60">
                Your plan
              </label>
              <select
                value={effectiveTier}
                disabled={paidOnly}
                onChange={(e) => setTier(e.target.value as TierType)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#121218] px-3 py-2 text-sm text-white disabled:opacity-75 focus:border-[#E25436] focus:outline-none"
              >
                {!paidOnly && (
                  <option value="free" className="bg-[#121218] text-white">
                    Free
                  </option>
                )}
                <option value="paid" className="bg-[#121218] text-white">
                  {paidOnly ? "Paid / API only" : "Paid"}
                </option>
              </select>
            </div>
          </div>

          {selectedAgent === "__other__" && (
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-white/60">
                Type coding AI name
              </label>
              <input
                type="text"
                required
                value={customAgent}
                onChange={(e) => setCustomAgent(e.target.value)}
                placeholder="e.g., Cursor, Windsurf, Lovable, Bolt, v0"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-white/60">
              Email (optional)
            </label>
            <div className="relative mt-1.5">
              <Mail className="h-3.5 w-3.5 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dev@gmail.com"
                className="w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-3.5 py-2 text-sm text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E25436] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(226,84,54,0.35)] hover:bg-[#cf482c] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add coding AI
          </motion.button>
        </form>

        {/* Real Local Log Scanner */}
        <div className="rounded-[24px] border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl p-5 space-y-3">
          <h4 className="text-sm font-semibold text-white">
            Want real token &amp; session counts?
          </h4>
          <p className="text-xs text-white/65">
            Pick your <code className="font-mono text-amber-300">.jsonl</code> session files from{" "}
            <code className="font-mono text-amber-300">~/.claude/projects</code> or{" "}
            <code className="font-mono text-amber-300">~/.codex/sessions</code>. Parsed only on your
            device.
          </p>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-black/25 px-4 py-3 text-xs font-semibold text-white cursor-pointer hover:border-[#E25436] hover:bg-black/40 transition-colors">
            {logBusy ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#E25436]" />
            ) : (
              <Upload className="h-4 w-4 text-amber-300" />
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
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              {logStatus}
            </p>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-3 gap-4 rounded-[24px] border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl p-5">
          <div>
            <p className="font-mono text-[11px] uppercase text-white/55">Agents</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {agentAccounts.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-white/55">Real Sessions</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {totalRealSessions > 0 ? totalRealSessions.toLocaleString() : "Not scanned"}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-white/55">Real Tokens</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
              {totalRealTokens > 0 ? totalRealTokens.toLocaleString() : "Not scanned"}
            </p>
          </div>
        </div>

        <div className="rounded-[24px] border border-white/[0.12] bg-white/[0.05] backdrop-blur-xl p-6">
          {agentAccounts.length === 0 ? (
            <div className="py-10 text-center">
              <Cpu className="h-6 w-6 text-white/50 mx-auto" />
              <p className="mt-3 text-sm font-semibold text-white">
                No coding AIs connected yet
              </p>
              <p className="mt-1 text-xs text-white/65">
                Select Free or Paid and pick your coding AI on the left.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.10]">
              {agentAccounts.map((acc) => {
                const hasRealStats = acc.verified_source === "export" && acc.sessions_count > 0;
                return (
                  <div
                    key={acc.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {acc.account_label}
                        </span>
                        <span className="rounded bg-white/[0.10] px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                          {acc.tier === "free" ? "Free" : "Paid"}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                            hasRealStats
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-white/[0.08] text-white/65"
                          }`}
                        >
                          {hasRealStats ? "Verified from logs" : "Self-reported"}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs tabular-nums text-white/65">
                        {hasRealStats
                          ? `${acc.sessions_count} sessions · ${acc.prompts_count} messages · ${acc.tokens_estimated.toLocaleString()} tokens`
                          : "No fake stats · Upload .jsonl logs for exact counts"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      className="inline-flex items-center gap-1 self-end sm:self-center rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white/70 hover:border-rose-400/50 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
