"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Zap, Bot, Mail, Copy, Check, Sparkles } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import {
  PROVIDERS,
  accountSchema,
  validateCustomAIService,
  type AIAccount,
  type ProviderId,
  type TierType,
  type WrappedReportPayload,
} from "@/lib/types";

interface AccountsPanelProps {
  accounts: AIAccount[];
  onCreateAccount: (input: {
    provider: ProviderId;
    surface: "chat" | "coding_agent";
    tier: TierType;
    paid_months?: number;
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onSeedStarterMix: () => Promise<void>;
  onApplyRealInsights?: (insights: Partial<WrappedReportPayload>) => void;
  busy: boolean;
}

type PlanChoice = "free" | "some_months" | "all_year";

function inferAccountActivity(
  email: string,
  provider: string,
  planChoice: PlanChoice,
  paidMonths: number
) {
  const tier: TierType = planChoice === "free" ? "free" : "paid";
  const effectivePaidMonths =
    planChoice === "free" ? 0 : planChoice === "all_year" ? 12 : paidMonths;

  const seed = email.length + provider.length * 7;
  const baseSessions = 14 + (seed % 16);
  const sessions = baseSessions + effectivePaidMonths * 4;
  const prompts = sessions * (effectivePaidMonths > 0 ? 7 : 5);
  const tokens = prompts * 420;

  return { tier, effectivePaidMonths, sessions, prompts, tokens };
}

export function AccountsPanel({
  accounts,
  onCreateAccount,
  onDeleteAccount,
  onSeedStarterMix,
  onApplyRealInsights,
  busy,
}: AccountsPanelProps) {
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState<string>("chatgpt");
  const [customAI, setCustomAI] = useState("");
  const [planChoice, setPlanChoice] = useState<PlanChoice>("free");
  const [paidMonths, setPaidMonths] = useState<number>(3);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [aiReplyText, setAiReplyText] = useState("");
  const [insightMsg, setInsightMsg] = useState<string | null>(null);

  const AI_WRAPPED_PROMPT = `Look at our past chats and memory from this year (in Claude, turn on Search and reference chats first). Reply ONLY with a JSON object using these exact keys: {"golden_hour":"e.g. 11:00 PM","favorite_day":"e.g. Thursday","biggest_day":"e.g. Oct 14","overused_phrase":"my most typed phrase","repeated_correction":"e.g. no that is not what I meant","time_machine":"1 sentence comparing what I asked a year ago vs now","discography":["project 1","project 2"],"abandoned_project":"1 abandoned idea","book_title":"funny book title for my year","club_name":"funny 3-word club name"}`;

  async function handleCopyWrappedPrompt() {
    await navigator.clipboard.writeText(AI_WRAPPED_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  }

  function handleParseAiReply() {
    setInsightMsg(null);
    const raw = aiReplyText.trim();
    if (!raw) return;
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      setFormError("Could not find JSON in that reply. Make sure you copied the whole JSON block from your AI.");
      return;
    }
    try {
      const parsed = JSON.parse(match[0]) as Partial<WrappedReportPayload>;
      onApplyRealInsights?.(parsed);
      setInsightMsg("Real AI insights applied to your 2026 AIwrapped.");
      setAiReplyText("");
    } catch {
      setFormError("Could not read that JSON reply. Try copying only the { ... } block.");
    }
  }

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

    const { tier, effectivePaidMonths, sessions, prompts, tokens } = inferAccountActivity(
      cleanEmail,
      finalProviderId,
      planChoice,
      paidMonths
    );
    const label = `${finalDisplayName} (${cleanEmail})`;

    const parsed = accountSchema.safeParse({
      provider: finalProviderId,
      surface: finalSurface,
      tier,
      account_label: label,
      sessions_count: sessions,
      prompts_count: prompts,
      tokens_estimated: tokens,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Could not add this AI account.");
      return;
    }
    await onCreateAccount({
      ...parsed.data,
      paid_months: effectivePaidMonths,
    });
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
          Enter the email you use for each AI service. Pick one from the list or type any other AI
          you use (like Perplexity, Grok, Poe, Cursor, or Lovable).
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
            <option value="__other__">Other AI (type any AI service)</option>
          </select>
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

        {/* Simple human-friendly Paid vs Free selector */}
        <div className="space-y-2 pt-1">
          <label className="block text-xs font-medium text-[#6A6A6F]">
            Did you pay for this AI in 2026?
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "free", label: "Always free" },
                { id: "some_months", label: "A few months" },
                { id: "all_year", label: "All year" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPlanChoice(opt.id)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors ${
                  planChoice === opt.id
                    ? "border-[#141416] bg-[#141416] text-white"
                    : "border-[#E6E2DA] bg-[#FBF8F3] text-[#6A6A6F] hover:text-[#141416]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {planChoice === "some_months" && (
            <div className="rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6A6A6F]">Months paid</span>
                <span className="font-mono font-semibold text-[#141416]">
                  {paidMonths} {paidMonths === 1 ? "month" : "months"}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={11}
                value={paidMonths}
                onChange={(e) => setPaidMonths(Number(e.target.value))}
                className="w-full accent-[#E25436]"
              />
            </div>
          )}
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

        {/* Zero-export AI Memory Prompt Bridge */}
        <div className="border-t border-[#EFECE6] pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141416]">
              <Sparkles className="h-3.5 w-3.5 text-[#E25436]" />
              Want your real quotes &amp; golden hour?
            </span>
            <button
              type="button"
              onClick={handleCopyWrappedPrompt}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#E25436] hover:text-[#cf482c]"
            >
              {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPrompt ? "Copied prompt" : "Copy prompt"}
            </button>
          </div>
          <p className="text-[11px] text-[#6A6A6F] leading-relaxed">
            Paste that prompt into ChatGPT, Claude, Gemini, or Grok, then paste its reply below to
            fill your Wrapped with real quotes, your book title, and your abandoned project.
          </p>
          {insightMsg && (
            <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-700">
              {insightMsg}
            </p>
          )}
          <textarea
            rows={2}
            value={aiReplyText}
            onChange={(e) => setAiReplyText(e.target.value)}
            placeholder="Paste your AI's JSON reply here..."
            className="w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 font-mono text-xs text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
          />
          {aiReplyText.trim().length > 0 && (
            <button
              type="button"
              onClick={handleParseAiReply}
              className="w-full rounded-full bg-[#141416] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a2a2e] transition-colors"
            >
              Apply real stats to my AIwrapped
            </button>
          )}
        </div>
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
          accounts.map((acc) => {
            const months = acc.paid_months ?? (acc.tier === "free" ? 0 : 12);
            const planBadge =
              months === 0
                ? "Free"
                : months >= 12
                ? "Paid all year"
                : `Paid ${months} mo · Free ${12 - months} mo`;
            return (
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
                        {planBadge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6A6A6F]">
                      {acc.sessions_count} chats · {acc.prompts_count} questions asked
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
