"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Terminal, Cpu, Trash2, Mail, Plus } from "lucide-react";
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
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
}

type UsageLevel = "light" | "weekly" | "daily";

const DEV_USAGE_PRESETS: Record<UsageLevel, { sessions: number; prompts: number; label: string }> = {
  light: { sessions: 10, prompts: 60, label: "Occasional (a few times a month)" },
  weekly: { sessions: 40, prompts: 260, label: "Regular (a few times a week)" },
  daily: { sessions: 140, prompts: 980, label: "Daily (every day)" },
};

export function DevAgentPanel({
  accounts,
  onAddAgentAccount,
  onDeleteAccount,
}: DevAgentPanelProps) {
  const [email, setEmail] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<string>("claude_code");
  const [customAgent, setCustomAgent] = useState("");
  const [tier, setTier] = useState<TierType>("free");
  const [usage, setUsage] = useState<UsageLevel>("weekly");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const agentAccounts = accounts.filter((a) => a.surface === "coding_agent");
  const codingProviders = PROVIDERS.filter((p) => p.surface === "coding_agent");

  async function handleConnectDev(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Enter the email you use for this coding AI.");
      return;
    }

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

    const preset = DEV_USAGE_PRESETS[usage];

    await onAddAgentAccount({
      provider: finalProviderId,
      surface: "coding_agent",
      tier,
      account_label: `${finalName} (${cleanEmail})`,
      sessions_count: preset.sessions,
      prompts_count: preset.prompts,
      tokens_estimated: preset.prompts * 820,
    });
    setEmail("");
    setCustomAgent("");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleConnectDev}
        className="lg:col-span-5 rounded-2xl border border-[#1E1E24] bg-[#141416] p-6 text-[#F4F4F6] space-y-4 h-fit"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#E25436]" />
            <h3 className="text-sm font-semibold tracking-tight text-white">
              Add Coding AI
            </h3>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#E25436]">
            Self-Reported
          </span>
        </div>

        <p className="text-xs text-[#9A9AA6] leading-relaxed">
          We cannot read your private Claude Code or Codex sessions from an email alone. Choose
          your actual plan (Free or Paid) and how often you use it for an honest estimate.
        </p>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
            Email used for coding AI
          </label>
          <div className="relative mt-1.5">
            <Mail className="h-3.5 w-3.5 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@gmail.com"
              className="w-full rounded-xl border border-white/10 bg-[#0A0A0C] pl-9 pr-3.5 py-2 text-sm text-white placeholder-[#5A5A64] focus:border-[#E25436] focus:outline-none"
            />
          </div>
        </div>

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
            How often do you use it?
          </label>
          <select
            value={usage}
            onChange={(e) => setUsage(e.target.value as UsageLevel)}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 text-sm text-white focus:border-[#E25436] focus:outline-none"
          >
            {Object.entries(DEV_USAGE_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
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

      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Agents</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141416]">
              {agentAccounts.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase text-[#6A6A6F]">Est. Sessions</p>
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
                No coding AIs connected yet
              </p>
              <p className="mt-1 text-xs text-[#6A6A6F]">
                Enter your email, select Free or Paid, and pick your coding AI on the left.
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
                    <span className="rounded bg-[#EFECE6] px-2 py-0.5 font-mono text-[10px] uppercase text-[#141416]">
                      {acc.tier}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs tabular-nums text-[#6A6A6F]">
                    Estimated: {acc.sessions_count} sessions · {acc.prompts_count} turns ·{" "}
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
