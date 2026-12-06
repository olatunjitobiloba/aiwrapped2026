"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Trash2, Zap, Bot, Mail, Loader2 } from "lucide-react";
import { springSnappy } from "@/lib/motion";
import { scanGmailForAIAccounts } from "@/lib/gmail-scanner";
import type { AIAccount, WrappedReportPayload } from "@/lib/types";

interface AccountsPanelProps {
  accounts: AIAccount[];
  onMergeSyncedAccounts: (
    syncedAccounts: AIAccount[],
    insights?: Partial<WrappedReportPayload>
  ) => void;
  onDeleteAccount: (id: string) => Promise<void>;
  onSeedStarterMix: () => Promise<void>;
  busy: boolean;
}

export function AccountsPanel({
  accounts,
  onMergeSyncedAccounts,
  onDeleteAccount,
  onSeedStarterMix,
  busy,
}: AccountsPanelProps) {
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<string | null>(null);
  const [gmailError, setGmailError] = useState<string | null>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
  const hasGmailAccounts = accounts.some((a) => a.verified_source === "gmail");

  async function handleOneTapGmail() {
    setGmailError(null);
    setGmailStatus(null);
    if (!googleClientId) {
      setGmailError(
        "Gmail connect is almost ready. Click Try sample above to preview AIwrapped right now."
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

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5 h-fit">
        {/* ONLY 1-Tap Gmail Card */}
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
      </div>

      {/* Connected Accounts List */}
      <div className="lg:col-span-7 divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
        {accounts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#141416]">No AI accounts connected yet</p>
            <p className="mt-1 text-xs text-[#6A6A6F]">
              Tap &quot;Find my AIs with Gmail&quot; on the left, or click Try sample to preview.
            </p>
          </div>
        ) : (
          accounts.map((acc) => {
            const sourceBadge =
              acc.verified_source === "gmail"
                ? "Verified via Gmail"
                : acc.verified_source === "extension"
                ? "Verified via Browser"
                : "Sample";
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
