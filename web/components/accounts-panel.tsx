"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Zap, Bot, Terminal, Mail } from "lucide-react";
import { springSnappy } from "@/lib/motion";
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
  onCreateAccount,
  onDeleteAccount,
  onSeedStarterMix,
  busy,
}: AccountsPanelProps) {
  const [email, setEmail] = useState("you@gmail.com");
  const [provider, setProvider] = useState<ProviderId>("chatgpt");
  const [tier, setTier] = useState<TierType>("free");
  const [sessions, setSessions] = useState("24");
  const [prompts, setPrompts] = useState("180");
  const [tokens, setTokens] = useState("85000");
  const [formError, setFormError] = useState<string | null>(null);

  const selectedMeta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setFormError("Please enter a valid email address for this AI service.");
      return;
    }
    const label = `${selectedMeta.name} (${cleanEmail})`;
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

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold tracking-tight text-[#141416]">
            Add email &amp; AI service
          </h3>
          <motion.button
            type="button"
            onClick={onSeedStarterMix}
            disabled={busy}
            whileTap={{ scale: 0.97 }}
            transition={springSnappy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-[#F7F4EE] px-3 py-1 text-xs font-medium text-[#141416] hover:bg-[#EFECE6] disabled:opacity-50 transition-colors"
          >
            <Zap className="h-3 w-3 text-[#E25436]" />
            Sample mix
          </motion.button>
        </div>

        <p className="text-xs text-[#6A6A6F] leading-relaxed">
          Add as many emails and AI services as you use. No login required. Note: AI apps do not
          share private chat histories from an email address alone, so you can adjust counts below
          or drop an export file in Conversations.
        </p>

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#6A6A6F]">
            Email used for this AI service
          </label>
          <div className="relative mt-1.5">
            <Mail className="h-3.5 w-3.5 text-[#6A6A6F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] pl-9 pr-3.5 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#6A6A6F]">AI service</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderId)}
              className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
            >
              <optgroup label="Chat AIs">
                {PROVIDERS.filter((p) => p.surface === "chat").map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Coding Assistants">
                {PROVIDERS.filter((p) => p.surface === "coding_agent").map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6A6A6F]">Plan</label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as TierType)}
              className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
            >
              <option value="free">Free</option>
              <option value="paid">Paid / Pro</option>
              <option value="team">Team</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-[#6A6A6F]">Sessions</label>
            <input
              type="number"
              min={0}
              value={sessions}
              onChange={(e) => setSessions(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141416]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#6A6A6F]">Prompts</label>
            <input
              type="number"
              min={0}
              value={prompts}
              onChange={(e) => setPrompts(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141416]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#6A6A6F]">Est. tokens</label>
            <input
              type="number"
              min={0}
              value={tokens}
              onChange={(e) => setTokens(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#141416]"
            />
          </div>
        </div>

        <motion.button
          type="submit"
          disabled={busy}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E25436] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#cf482c] disabled:opacity-60 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add to my AIwrapped
        </motion.button>
      </form>

      <div className="lg:col-span-7 divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
        {accounts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#141416]">No AI accounts added yet</p>
            <p className="mt-1 text-xs text-[#6A6A6F]">
              Enter any email and pick an AI service on the left, or click Sample mix to preview.
            </p>
          </div>
        ) : (
          accounts.map((acc) => {
            const isAgent = acc.surface === "coding_agent";
            return (
              <div
                key={acc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F4EE] text-[#E25436]">
                    {isAgent ? <Terminal className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#141416]">
                        {acc.account_label}
                      </span>
                      <span className="rounded-md bg-[#EFECE6] px-2 py-0.5 font-mono text-[10px] uppercase text-[#141416]">
                        {acc.tier}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#6A6A6F]">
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
  );
}
