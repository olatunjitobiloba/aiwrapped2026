"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Zap,
  Bot,
  Mail,
  Loader2,
  Chrome,
  Download,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { springSnappy } from "@/lib/motion";
import { scanGmailForAIAccounts } from "@/lib/gmail-scanner";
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
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
    verified_source?: "gmail" | "extension" | "manual";
  }) => Promise<void>;
  onMergeSyncedAccounts: (
    syncedAccounts: AIAccount[],
    insights?: Partial<WrappedReportPayload>
  ) => void;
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
  onMergeSyncedAccounts,
  onDeleteAccount,
  onSeedStarterMix,
  busy,
}: AccountsPanelProps) {
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<string | null>(null);
  const [gmailError, setGmailError] = useState<string | null>(null);

  const [extInstalled, setExtInstalled] = useState(false);
  const [extBusy, setExtBusy] = useState(false);
  const [extStatus, setExtStatus] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState<string>("chatgpt");
  const [customAI, setCustomAI] = useState("");
  const [tier, setTier] = useState<TierType>("free");
  const [usage, setUsage] = useState<UsageLevel>("weekly");
  const [formError, setFormError] = useState<string | null>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
  const hasGmailAccounts = accounts.some((a) => a.verified_source === "gmail");
  const isCustom = provider === "__other__";
  const selectedMeta = PROVIDERS.find((p) => p.id === provider);

  useEffect(() => {
    if (document.documentElement.dataset.aiwrappedExtension === "installed") {
      setExtInstalled(true);
    }

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || !event.data) return;
      if (event.data.source !== "aiwrapped-extension") return;

      if (event.data.type === "EXTENSION_READY") {
        setExtInstalled(true);
      } else if (event.data.type === "SYNC_COMPLETE") {
        setExtBusy(false);
        const payload = event.data.payload as {
          ok?: boolean;
          accounts?: AIAccount[];
          insights?: Partial<WrappedReportPayload>;
          error?: string;
        };
        if (!payload?.ok) {
          setExtStatus(payload?.error || "Could not read open AI tabs.");
          return;
        }
        const synced = Array.isArray(payload.accounts) ? payload.accounts : [];
        if (synced.length === 0) {
          setExtStatus("No logged-in AI tabs found. Open ChatGPT or Claude in another tab first.");
          return;
        }
        setExtStatus(`Synced ${synced.length} logged-in AI tab(s) from your browser.`);
        onMergeSyncedAccounts(synced, payload.insights);
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onMergeSyncedAccounts]);

  async function handleOneTapGmail() {
    setGmailError(null);
    setGmailStatus(null);
    if (!googleClientId) {
      setGmailError(
        "Google Client ID is not configured on this deployment yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID in Vercel Settings, or add your AI below."
      );
      return;
    }

    setGmailBusy(true);
    try {
      const summary = await scanGmailForAIAccounts(googleClientId);
      if (summary.discoveredAccounts.length === 0) {
        setGmailStatus(
          `Checked ${summary.emailAddress}: no AI signup or receipt emails matched.`
        );
        return;
      }
      setGmailStatus(
        `Found ${summary.discoveredAccounts.length} AI service(s) on ${summary.emailAddress} (${summary.totalReceiptsFound} receipt(s), $${summary.totalSpendUsd} spent).`
      );
      onMergeSyncedAccounts(summary.discoveredAccounts, {
        monthly_activity: summary.monthlyActivity,
      });
    } catch (err) {
      setGmailError(
        err instanceof Error ? err.message : "Could not scan Gmail right now."
      );
    } finally {
      setGmailBusy(false);
    }
  }

  function handleSyncExtensionTabs() {
    setExtStatus(null);
    setExtBusy(true);
    window.postMessage(
      { source: "aiwrapped-web", type: "SYNC_NOW" },
      window.location.origin
    );
  }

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
      verified_source: "manual",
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
      <div className="lg:col-span-5 space-y-4 h-fit">
        {/* Primary 1-Tap Gmail Card (Mobile + Desktop) */}
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold tracking-tight text-[#141416]">
              Find my AIs with Gmail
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
            Tap once to check your Gmail only for AI welcome emails and payment receipts. Nothing
            is stored on a server.
          </p>

          <motion.button
            type="button"
            onClick={handleOneTapGmail}
            disabled={gmailBusy}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E25436] px-4 py-3 text-sm font-semibold text-white hover:bg-[#cf482c] disabled:opacity-60 transition-colors"
          >
            {gmailBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            {gmailBusy
              ? "Scanning Gmail..."
              : hasGmailAccounts
              ? "Scan another Gmail"
              : "Find my AIs with Gmail (1 Tap)"}
          </motion.button>

          {gmailStatus && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {gmailStatus}
            </div>
          )}
          {gmailError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {gmailError}
            </div>
          )}
        </div>

        {/* Desktop-Only 1-Click Chrome Extension Block */}
        <div className="hidden md:block rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Chrome className="h-4 w-4 text-[#E25436]" />
              <h4 className="text-sm font-semibold text-[#141416]">
                1-Click Browser Sync (Laptop)
              </h4>
            </div>
            {extInstalled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Installed
              </span>
            )}
          </div>

          {extInstalled ? (
            <>
              <p className="text-xs text-[#6A6A6F]">
                Reads your open logged-in ChatGPT, Claude, Gemini, DeepSeek, or Perplexity tabs
                for exact chat counts and times.
              </p>
              <motion.button
                type="button"
                onClick={handleSyncExtensionTabs}
                disabled={extBusy}
                whileTap={{ scale: 0.98 }}
                transition={springSnappy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141416] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2a2a2e] disabled:opacity-60 transition-colors"
              >
                {extBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Chrome className="h-3.5 w-3.5" />
                )}
                {extBusy ? "Reading open AI tabs..." : "Sync Open Browser Tabs (1 Click)"}
              </motion.button>
            </>
          ) : (
            <div className="space-y-2">
              <a
                href="/aiwrapped-extension.zip"
                download="aiwrapped-extension.zip"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E6E2DA] bg-[#F7F4EE] px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EFECE6] transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-[#E25436]" />
                On a laptop? Download 1-Click Chrome Extension (.zip)
              </a>
              <p className="font-mono text-[11px] text-[#6A6A6F]">
                Unzip -&gt; chrome://extensions -&gt; Load unpacked
              </p>
            </div>
          )}

          {extStatus && (
            <p className="text-xs text-[#141416] bg-[#F7F4EE] rounded-lg px-3 py-2">{extStatus}</p>
          )}
        </div>

        {/* Collapsed Manual Fallback */}
        <details className="rounded-2xl border border-[#E6E2DA] bg-white p-5 group">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-[#141416]">
            <span>Or add an AI manually</span>
            <ChevronDown className="h-4 w-4 text-[#6A6A6F] transition-transform group-open:rotate-180" />
          </summary>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#6A6A6F]">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3.5 py-2 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6A6A6F]">AI service</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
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
                  placeholder="e.g., Mistral, Poe, Lovable, NotebookLM"
                  className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3.5 py-2 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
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
                className="mt-1 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416] focus:border-[#E25436] focus:outline-none"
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
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141416] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2a2a2e] disabled:opacity-60 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add manual estimate
            </motion.button>
          </form>
        </details>
      </div>

      {/* Connected Accounts List */}
      <div className="lg:col-span-7 divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
        {accounts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#141416]">No AI accounts connected yet</p>
            <p className="mt-1 text-xs text-[#6A6A6F]">
              Tap &quot;Find my AIs with Gmail&quot; on the left, sync open browser tabs on desktop,
              or click Try sample.
            </p>
          </div>
        ) : (
          accounts.map((acc) => {
            const sourceBadge =
              acc.verified_source === "gmail"
                ? "Verified via Gmail"
                : acc.verified_source === "extension"
                ? "Verified via Browser"
                : "Estimated";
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
                        {acc.tier === "free" ? "Free plan" : "Paid plan"}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] uppercase ${
                          acc.verified_source === "gmail" || acc.verified_source === "extension"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {sourceBadge}
                      </span>
                      {(acc.spend_usd ?? 0) > 0 && (
                        <span className="rounded-md bg-[#141416] px-2 py-0.5 font-mono text-[10px] text-white">
                          ${acc.spend_usd} spent
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#6A6A6F]">
                      {acc.verified_source === "extension" ? "Synced: " : "Estimated: "}
                      {acc.sessions_count} chats · {acc.prompts_count} questions
                      {acc.first_seen_date ? ` · First seen ${acc.first_seen_date}` : ""}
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
