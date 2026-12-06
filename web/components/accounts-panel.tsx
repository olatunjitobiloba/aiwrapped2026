"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Zap, Bot, Mail } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import {
  PROVIDERS,
  accountSchema,
  validateCustomAIService,
  type AIAccount,
  type ProviderId,
  type TierType,
} from "@/lib/types";

interface AccountsPanelProps {
  accounts: AIAccount[];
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

type UsageLevel = "light" | "weekly" | "daily";

const USAGE_PRESETS: Record<UsageLevel, { sessions: number; prompts: number; label: string }> = {
  light: { sessions: 12, prompts: 45, label: "Occasional (a few times a month)" },
  weekly: { sessions: 48, prompts: 220, label: "Regular (a few times a week)" },
  daily: { sessions: 160, prompts: 850, label: "Daily (every day)" },
};

export function AccountsPanel({
  accounts,
  onCreateAccount,
  onDeleteAccount,
  onSeedStarterMix,
  busy,
}: AccountsPanelProps) {
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState<string>("chatgpt");
  const [customAI, setCustomAI] = useState("");
  const [tier, setTier] = useState<TierType>("free");
  const [usage, setUsage] = useState<UsageLevel>("weekly");
  const [formError, setFormError] = useState<string | null>(null);

  const isCustom = provider === "__other__";
  const selectedMeta = PROVIDERS.find((p) => p.id === provider);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setFormError("Enter the email address you used to sign up for this AI.");
      return;
    }

    let finalProviderId = provider;
    let finalDisplayName = selectedMeta?.name ?? provider;
    let finalSurface: "chat" | "coding_agent" =
      selectedMeta?.surface === "coding_agent" ? "coding_agent" : "chat";

    if (isCustom) {
      const check = validateCustomAIService(customAI);
      if (!check.valid) {
        setFormError(check.reason ?? "Please enter a valid AI service.");
        return;
      }
      finalProviderId = check.normalizedId;
      finalDisplayName = check.displayName;
      finalSurface = check.surface;
    }

    const preset = USAGE_PRESETS[usage];
    const label = `${finalDisplayName} (${cleanEmail})`;

    const parsed = accountSchema.safeParse({
      provider: finalProviderId,
      surface: finalSurface,
      tier,
      account_label: label,
      sessions_count: preset.sessions,
      prompts_count: preset.prompts,
      tokens_estimated: preset.prompts * 420,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Could not add this AI account.");
      return;
    }
    await onCreateAccount(parsed.data);
    setEmail("");
    setCustomAI("");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold tracking-tight text-[#141416]">
            Add your email &amp; AI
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
            Try sample
          </motion.button>
        </div>

        <p className="text-xs text-[#6A6A6F] leading-relaxed">
          We cannot read your private chats from just an email address, so tell us your plan and
          how often you use each AI to build an honest estimate.
        </p>

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#6A6A6F]">Email address</label>
          <div className="relative mt-1.5">
            <Mail className="h-3.5 w-3.5 text-[#6A6A6F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] pl-9 pr-3.5 py-2.5 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#6A6A6F]">AI service</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
            >
              {PROVIDERS.filter((p) => p.surface === "chat").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="__other__">Other AI (type any AI)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6A6A6F]">Your plan</label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as TierType)}
              className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
            >
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        {isCustom && (
          <div>
            <label className="block text-xs font-medium text-[#6A6A6F]">
              Type AI service name
            </label>
            <input
              type="text"
              required
              value={customAI}
              onChange={(e) => setCustomAI(e.target.value)}
              placeholder="e.g., Mistral, Poe, Lovable, NotebookLM, Meta AI"
              className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#6A6A6F]">
            How often do you use it?
          </label>
          <select
            value={usage}
            onChange={(e) => setUsage(e.target.value as UsageLevel)}
            className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
          >
            {Object.entries(USAGE_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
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
              Type your email and pick or enter an AI on the left, or click Try sample.
            </p>
          </div>
        ) : (
          accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F4EE] text-[#E25436]">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#141416]">
                      {acc.account_label}
                    </span>
                    <span className="rounded-md bg-[#EFECE6] px-2 py-0.5 font-mono text-[10px] uppercase text-[#141416]">
                      {acc.tier === "free" ? "Free plan" : "Paid plan"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6A6A6F]">
                    Estimated: {acc.sessions_count} chats · {acc.prompts_count} questions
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
          ))
        )}
      </div>
    </div>
  );
}
