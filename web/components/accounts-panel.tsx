"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2, Zap, Bot, Terminal } from "lucide-react";
import {
  PROVIDERS,
  accountSchema,
  type AIAccount,
  type ExperienceMode,
  type ProviderId,
  type TierType,
} from "@/lib/types";

interface AccountsPanelProps {
  accounts: AIAccount[];
  mode: ExperienceMode;
  onCreateAccount: (input: {
    provider: ProviderId;
    surface: "chat" | "coding_agent";
    tier: TierType;
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onSeedStarterMix: () => Promise<void>;
  busy: boolean;
}

export function AccountsPanel({
  accounts,
  mode,
  onCreateAccount,
  onDeleteAccount,
  onSeedStarterMix,
  busy,
}: AccountsPanelProps) {
  const [provider, setProvider] = useState<ProviderId>("claude");
  const [tier, setTier] = useState<TierType>("free");
  const [label, setLabel] = useState("Personal Claude Free");
  const [sessions, setSessions] = useState("24");
  const [prompts, setPrompts] = useState("180");
  const [tokens, setTokens] = useState("85000");
  const [formError, setFormError] = useState<string | null>(null);

  const selectedMeta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  function handleProviderChange(next: ProviderId) {
    setProvider(next);
    const meta = PROVIDERS.find((p) => p.id === next);
    if (meta) {
      setLabel(`${meta.name} (${tier.charAt(0).toUpperCase() + tier.slice(1)})`);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = accountSchema.safeParse({
      provider,
      surface: selectedMeta.surface,
      tier,
      account_label: label,
      sessions_count: sessions,
      prompts_count: prompts,
      tokens_estimated: tokens,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid account details.");
      return;
    }
    await onCreateAccount(parsed.data);
  }

  const visibleProviders =
    mode === "everyday"
      ? PROVIDERS
      : PROVIDERS;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Add Account Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Connect AI Account</h3>
          <button
            type="button"
            onClick={onSeedStarterMix}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 transition"
          >
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Quick Starter Mix
          </button>
        </div>

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700">AI Platform / Agent</label>
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            <optgroup label="Chat AIs (Non-Technical & Everyday)">
              {visibleProviders
                .filter((p) => p.surface === "chat")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.desc}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Coding Agents (Technical & Dev)">
              {visibleProviders
                .filter((p) => p.surface === "coding_agent")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.desc}
                  </option>
                ))}
            </optgroup>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Account Tier</label>
            <select
              value={tier}
              onChange={(e) => {
                const nextTier = e.target.value as TierType;
                setTier(nextTier);
                setLabel(`${selectedMeta.name} (${nextTier.charAt(0).toUpperCase() + nextTier.slice(1)})`);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="free">Free Account</option>
              <option value="paid">Paid / Pro</option>
              <option value="team">Team / Enterprise</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Account Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">Sessions</label>
            <input
              type="number"
              min={0}
              value={sessions}
              onChange={(e) => setSessions(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">Prompts</label>
            <input
              type="number"
              min={0}
              value={prompts}
              onChange={(e) => setPrompts(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">Est. Tokens</label>
            <input
              type="number"
              min={0}
              value={tokens}
              onChange={(e) => setTokens(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
        >
          <Plus className="h-4 w-4" />
          Add AI Account
        </button>
      </form>

      {/* Connected Accounts List */}
      <div className="lg:col-span-7 space-y-3">
        {accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">No AI Accounts Connected Yet</p>
            <p className="mt-1 text-xs text-slate-600">
              Add your Claude Free, Claude Paid, ChatGPT, Gemini, DeepSeek, or coding-agent accounts
              to include them in your AI Wrapped and Cross-AI Sync.
            </p>
          </div>
        ) : (
          accounts.map((acc) => {
            const isAgent = acc.surface === "coding_agent";
            return (
              <div
                key={acc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isAgent ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    {isAgent ? <Terminal className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{acc.account_label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          acc.tier === "free"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {acc.tier}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                        {isAgent ? "Coding Agent" : "Chat AI"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {acc.sessions_count} sessions · {acc.prompts_count} prompts ·{" "}
                      {acc.tokens_estimated.toLocaleString()} tokens
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAccount(acc.id)}
                  disabled={busy}
                  aria-label={`Remove ${acc.account_label}`}
                  className="inline-flex items-center gap-1 self-end sm:self-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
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
  );
}
