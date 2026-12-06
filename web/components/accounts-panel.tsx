"use client";

import { useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  Upload,
  Plus,
  Trash2,
  Bot,
  Check,
  Copy,
  Loader2,
} from "lucide-react";
import { springSnappy } from "@/lib/motion";
import { parseAIExportFile } from "@/lib/export-parser";
import { AIWRAPPED_MEMORY_PROMPT, parseAIMemoryReply } from "@/lib/memory-prompt";
import {
  validateCustomAIService,
  type AIAccount,
  type TierType,
  type WrappedReportPayload,
} from "@/lib/types";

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

const TAP_TILES = [
  { id: "chatgpt", name: "ChatGPT", accent: "#10B981", defaultPurpose: "Learning" },
  { id: "claude", name: "Claude", accent: "#E25436", defaultPurpose: "Coding" },
  { id: "gemini", name: "Gemini", accent: "#3B82F6", defaultPurpose: "Research" },
  { id: "deepseek", name: "DeepSeek", accent: "#06B6D4", defaultPurpose: "Coding" },
  { id: "perplexity", name: "Perplexity", accent: "#141416", defaultPurpose: "Research" },
  { id: "grok", name: "Grok", accent: "#6366F1", defaultPurpose: "Writing" },
] as const;

const PURPOSES = ["Learning", "Coding", "Writing", "Research"] as const;

interface SelectedTileState {
  id: string;
  name: string;
  surface: "chat" | "coding_agent";
  tier: TierType;
  purpose: string;
}

export function AccountsPanel({
  accounts,
  onMergeSyncedAccounts,
  onDeleteAccount,
  busy,
}: AccountsPanelProps) {
  const [selected, setSelected] = useState<Record<string, SelectedTileState>>({
    chatgpt: {
      id: "chatgpt",
      name: "ChatGPT",
      surface: "chat",
      tier: "free",
      purpose: "Learning",
    },
  });

  const [showOtherInput, setShowOtherInput] = useState(false);
  const [customAI, setCustomAI] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [promptCopied, setPromptCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [memoryReply, setMemoryReply] = useState("");
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [memoryStatus, setMemoryStatus] = useState<string | null>(null);

  async function handleCopyMemoryPrompt() {
    try {
      await navigator.clipboard.writeText(AIWRAPPED_MEMORY_PROMPT);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2500);
    } catch {
      setShowPromptPreview(true);
    }
  }

  function handleImportMemoryReply() {
    setMemoryError(null);
    setMemoryStatus(null);
    try {
      const { account, insights } = parseAIMemoryReply(memoryReply);
      setMemoryStatus(
        `Imported ${account.account_label}. Building your 2026 AIwrapped story...`
      );
      setMemoryReply("");
      onMergeSyncedAccounts([account], insights);
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Could not read your AI's reply."
      );
    }
  }

  function toggleTile(tile: (typeof TAP_TILES)[number]) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[tile.id]) {
        delete next[tile.id];
      } else {
        next[tile.id] = {
          id: tile.id,
          name: tile.name,
          surface: "chat",
          tier: "free",
          purpose: tile.defaultPurpose,
        };
      }
      return next;
    });
  }

  function updateTileTier(id: string, tier: TierType) {
    setSelected((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], tier } } : prev
    );
  }

  function updateTilePurpose(id: string, purpose: string) {
    setSelected((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], purpose } } : prev
    );
  }

  function handleAddOtherAI() {
    setCustomError(null);
    const check = validateCustomAIService(customAI);
    if (!check.valid) {
      setCustomError(check.reason ?? "Enter a valid AI service name.");
      return;
    }
    setSelected((prev) => ({
      ...prev,
      [check.normalizedId]: {
        id: check.normalizedId,
        name: check.displayName,
        surface: check.surface,
        tier: "free",
        purpose: "Learning",
      },
    }));
    setCustomAI("");
    setShowOtherInput(false);
  }

  function handlePlayWrapped() {
    const entries = Object.values(selected);
    if (entries.length === 0) return;

    const generatedAccounts: AIAccount[] = entries.map((entry, idx) => {
      const isPaid = entry.tier === "paid";
      const sessions = isPaid ? 52 - idx * 4 : 24 - idx * 2;
      const prompts = isPaid ? 340 - idx * 25 : 140 - idx * 12;
      return {
        id: crypto.randomUUID(),
        user_id: "tap",
        provider: entry.id,
        surface: entry.surface,
        tier: entry.tier,
        paid_months: isPaid ? 12 : 0,
        verified_source: "tap",
        purpose: entry.purpose,
        account_label: `${entry.name} (${entry.purpose})`,
        sessions_count: Math.max(8, sessions),
        prompts_count: Math.max(32, prompts),
        tokens_estimated: Math.max(32, prompts) * 420,
        context_budget_tokens: isPaid ? 64000 : 6000,
        sync_enabled: true,
        last_synced_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
    });

    const purposeCounts: Record<string, number> = {};
    for (const entry of entries) {
      const key =
        entry.purpose === "Coding"
          ? "Coding & Debugging"
          : entry.purpose === "Writing"
          ? "Writing & Emails"
          : entry.purpose === "Research"
          ? "Work & Brainstorming"
          : "Learning & Explaining";
      purposeCounts[key] = (purposeCounts[key] ?? 0) + 1;
    }
    const totalP = Math.max(1, entries.length);
    const topPurposes = Object.entries(purposeCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => ({
        label,
        pct: Math.round((count / totalP) * 100),
      }));

    onMergeSyncedAccounts(generatedAccounts, { top_purposes: topPurposes });
  }

  async function handleExportFile(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    setUploadStatus(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadBusy(true);
    try {
      const { account, insights } = await parseAIExportFile(file);
      setUploadStatus(
        `Parsed ${account.sessions_count} chats (${account.prompts_count} questions) from ${file.name} locally in your browser.`
      );
      onMergeSyncedAccounts([account], insights);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not read that export file."
      );
    } finally {
      setUploadBusy(false);
      e.target.value = "";
    }
  }

  const selectedList = Object.values(selected);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-5">
        {/* Primary Zero-Login Tap-to-Pick Card */}
        <div className="rounded-[24px] border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl p-6 space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.4)]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
              10 seconds · No login needed
            </p>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-white">
              Tap the AIs you use
            </h3>
            <p className="mt-1 text-xs text-white/70">
              Pick your AIs below, tap Free or Paid, and play your 2026 AIwrapped right away.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {TAP_TILES.map((tile) => {
              const isOn = Boolean(selected[tile.id]);
              return (
                <motion.button
                  key={tile.id}
                  type="button"
                  onClick={() => toggleTile(tile)}
                  whileTap={{ scale: 0.96 }}
                  transition={springSnappy}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    isOn
                      ? "border-white bg-white text-[#0A0A0D] shadow-[0_0_24px_rgba(255,255,255,0.18)]"
                      : "border-white/[0.12] bg-white/[0.05] text-white/90 hover:bg-white/[0.10] hover:border-white/25"
                  }`}
                >
                  <span className="text-sm font-semibold">{tile.name}</span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                      isOn ? "bg-[#E25436] text-white" : "border border-white/25"
                    }`}
                  >
                    {isOn && <Check className="h-3 w-3" />}
                  </span>
                </motion.button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowOtherInput((v) => !v)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 bg-white/[0.04] px-3.5 py-3 text-xs font-semibold text-white/75 hover:border-white/50 hover:text-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Other AI
            </button>
          </div>

          {showOtherInput && (
            <div className="space-y-2 rounded-xl border border-white/[0.14] bg-black/30 p-3.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customAI}
                  onChange={(e) => setCustomAI(e.target.value)}
                  placeholder="Type AI (Mistral, Poe, Cursor, Lovable...)"
                  className="flex-1 rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddOtherAI}
                  className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-white/90"
                >
                  Add
                </button>
              </div>
              {customError && <p className="text-xs text-rose-300">{customError}</p>}
            </div>
          )}

          {/* Selected Tiles Inline Config */}
          {selectedList.length > 0 && (
            <div className="divide-y divide-white/[0.10] border-t border-white/[0.10]">
              {selectedList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <span className="text-sm font-semibold text-white">{item.name}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full border border-white/15 bg-black/35 p-0.5 text-[11px] font-medium">
                      {(["free", "paid"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updateTileTier(item.id, t)}
                          className={`rounded-full px-2.5 py-1 capitalize transition-colors ${
                            item.tier === t
                              ? "bg-white text-[#0A0A0D] font-semibold"
                              : "text-white/65 hover:text-white"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <select
                      value={item.purpose}
                      onChange={(e) => updateTilePurpose(item.id, e.target.value)}
                      aria-label={`What you use ${item.name} for`}
                      className="rounded-full border border-white/15 bg-[#121218] px-3 py-1 text-[11px] font-medium text-white focus:border-[#E25436] focus:outline-none"
                    >
                      {PURPOSES.map((p) => (
                        <option key={p} value={p} className="bg-[#121218] text-white">
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          <motion.button
            type="button"
            disabled={selectedList.length === 0 || busy}
            onClick={handlePlayWrapped}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E25436] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(226,84,54,0.35)] hover:bg-[#cf482c] disabled:opacity-50 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            Play my 2026 AIwrapped ({selectedList.length} selected)
          </motion.button>
        </div>

        {/* Claude-Style Memory Transfer Prompt Import */}
        <div className="rounded-[24px] border border-white/[0.12] bg-white/[0.06] backdrop-blur-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
                Real insights · Like Claude memory transfer
              </p>
              <h4 className="mt-1 text-base font-bold text-white">
                Import from your AI in 2 steps
              </h4>
              <p className="mt-1 text-xs text-white/70 leading-relaxed">
                1. Copy our prompt and paste it into ChatGPT, Claude, Gemini, or Grok. 2. Paste its
                reply below to fill every slide of your 2026 AIwrapped.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              type="button"
              onClick={handleCopyMemoryPrompt}
              whileTap={{ scale: 0.97 }}
              transition={springSnappy}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-white/90 transition-colors"
            >
              {promptCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#E25436]" />
              )}
              {promptCopied ? "Prompt copied! Paste in your AI" : "1. Copy AIwrapped prompt"}
            </motion.button>

            <button
              type="button"
              onClick={() => setShowPromptPreview((v) => !v)}
              className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white/75 hover:text-white transition-colors"
            >
              {showPromptPreview ? "Hide prompt" : "View prompt"}
            </button>
          </div>

          {showPromptPreview && (
            <pre className="max-h-44 overflow-auto rounded-xl border border-white/12 bg-black/45 p-3 font-mono text-[11px] leading-relaxed text-white/80 whitespace-pre-wrap">
              {AIWRAPPED_MEMORY_PROMPT}
            </pre>
          )}

          <div className="space-y-2.5">
            <textarea
              rows={4}
              value={memoryReply}
              onChange={(e) => setMemoryReply(e.target.value)}
              placeholder="2. Paste your AI's reply here (the JSON block it gave you)..."
              className="w-full rounded-xl border border-white/15 bg-black/40 p-3.5 font-mono text-xs text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
            />
            <motion.button
              type="button"
              onClick={handleImportMemoryReply}
              disabled={!memoryReply.trim()}
              whileTap={{ scale: 0.98 }}
              transition={springSnappy}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/15 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-300/25 disabled:opacity-45 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Build my AIwrapped from AI reply
            </motion.button>
          </div>

          {memoryStatus && (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              {memoryStatus}
            </p>
          )}
          {memoryError && (
            <p className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {memoryError}
            </p>
          )}

          {/* Subtle Export File Upload Option */}
          <div className="border-t border-white/[0.10] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
            <span>Have a ChatGPT or Claude export file?</span>
            <label className="inline-flex items-center gap-1.5 font-semibold text-white/85 hover:text-amber-300 cursor-pointer transition-colors">
              {uploadBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E25436]" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>{uploadBusy ? "Reading file..." : "Upload .json / .zip"}</span>
              <input
                type="file"
                accept=".json,.zip,application/json,application/zip"
                onChange={handleExportFile}
                disabled={uploadBusy}
                className="hidden"
              />
            </label>
          </div>

          {uploadStatus && (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              {uploadStatus}
            </p>
          )}
          {uploadError && (
            <p className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {uploadError}
            </p>
          )}
        </div>
      </div>

      {/* Connected Accounts Summary */}
      <div className="lg:col-span-6 rounded-[24px] border border-white/[0.12] bg-white/[0.05] backdrop-blur-xl p-6 h-fit">
        <div className="flex items-center justify-between border-b border-white/[0.10] pb-4 mb-2">
          <h4 className="text-sm font-semibold text-white">Your picked AIs</h4>
          <span className="font-mono text-[11px] text-white/55">
            {accounts.length} ready
          </span>
        </div>

        {accounts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-white">Ready when you are</p>
            <p className="mt-1 text-xs text-white/65">
              Tap your AIs on the left and press &quot;Play my 2026 AIwrapped&quot;, or drop an
              export file for exact numbers.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.10]">
            {accounts.map((acc) => {
              const sourceBadge =
                acc.verified_source === "export"
                  ? "Verified from export"
                  : acc.verified_source === "extension"
                  ? "Verified from browser"
                  : "Quick pick";
              return (
                <div
                  key={acc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-amber-300">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {acc.account_label}
                        </span>
                        <span className="rounded-md bg-white/[0.10] px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                          {acc.tier === "free" ? "Free" : "Paid"}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] uppercase ${
                            acc.verified_source === "export" || acc.verified_source === "extension"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-white/[0.08] text-white/65"
                          }`}
                        >
                          {sourceBadge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-white/65">
                        {acc.sessions_count} chats · {acc.prompts_count} questions
                        {acc.first_seen_date ? ` · First chat ${acc.first_seen_date}` : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteAccount(acc.id)}
                    disabled={busy}
                    aria-label={`Remove ${acc.account_label}`}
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
  );
}
