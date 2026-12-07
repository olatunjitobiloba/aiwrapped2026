"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  Upload,
  Trash2,
  Check,
  Copy,
  Loader2,
  ArrowRight,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { springSnappy } from "@/lib/motion";
import { parseAIExportFile } from "@/lib/export-parser";
import {
  AIWRAPPED_MEMORY_PROMPT,
  parseAIMemoryReply,
  parseSidebarTranscript,
} from "@/lib/memory-prompt";
import { AI_LAUNCHERS, buildAILaunchUrl, type AILauncher } from "@/lib/ai-launchers";
import type { AIAccount, WrappedReportPayload } from "@/lib/types";

interface AccountsPanelProps {
  accounts: AIAccount[];
  onMergeSyncedAccounts: (
    syncedAccounts: AIAccount[],
    insights?: Partial<WrappedReportPayload>
  ) => void;
  onDeleteAccount: (id: string) => Promise<void>;
  onUpdateAccountCounts?: (
    id: string,
    promptsCount: number,
    sessionsCount: number
  ) => void;
  onPreviewDemo: () => void;
  busy: boolean;
}

export function AccountsPanel({
  accounts,
  onMergeSyncedAccounts,
  onDeleteAccount,
  onUpdateAccountCounts,
  onPreviewDemo,
  busy,
}: AccountsPanelProps) {
  const [promptCopied, setPromptCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [memoryReply, setMemoryReply] = useState("");
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [memoryStatus, setMemoryStatus] = useState<string | null>(null);

  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrompts, setEditPrompts] = useState("");
  const [editSessions, setEditSessions] = useState("");
  const [showSidebarBooster, setShowSidebarBooster] = useState(false);
  const [sidebarText, setSidebarText] = useState("");
  const [lastLaunchedAI, setLastLaunchedAI] = useState<string | null>(null);
  const [returnHighlight, setReturnHighlight] = useState(false);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!lastLaunchedAI) return;
    const onReturn = () => {
      if (document.visibilityState === "hidden") return;
      setReturnHighlight(true);
      replyTextareaRef.current?.focus();
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [lastLaunchedAI]);

  function handleLaunchAI(launcher: AILauncher) {
    // Synchronous clipboard write + window.open in the same click handler so iOS Safari never blocks the tab
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(AIWRAPPED_MEMORY_PROMPT).catch(() => {});
    }
    const url = buildAILaunchUrl(launcher.id);
    window.open(url, "_blank", "noopener,noreferrer");
    setLastLaunchedAI(launcher.name);
    setReturnHighlight(false);
    setMemoryError(null);
    setMemoryStatus(
      launcher.supportsPrefill
        ? `Opening ${launcher.name} with your prompt ready (also copied to clipboard). Just hit Send!`
        : `Prompt copied! When ${launcher.name} opens, tap the chat box and hit Paste.`
    );
  }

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
      setMemoryStatus(`Imported ${account.account_label}. Opening your 2026 AIwrapped...`);
      setMemoryReply("");
      onMergeSyncedAccounts([account], insights);
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Could not read your AI's reply."
      );
    }
  }

  async function handleExportFiles(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    setUploadStatus(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploadBusy(true);
    try {
      const jsonlFiles = files.filter((f) => f.name.toLowerCase().endsWith(".jsonl"));
      if (jsonlFiles.length > 0) {
        let totalTurns = 0;
        let totalChars = 0;
        for (const file of jsonlFiles.slice(0, 50)) {
          const text = await file.text();
          const lines = text.split("\n").filter((l) => l.trim().length > 0);
          totalTurns += lines.length;
          totalChars += text.length;
        }
        const realTokens = Math.max(1, Math.round(totalChars / 4));
        const agentAccount: AIAccount = {
          id: crypto.randomUUID(),
          user_id: "export",
          provider: "claude_code",
          surface: "coding_agent",
          tier: "paid",
          paid_months: 12,
          verified_source: "export",
          purpose: "Coding & Debugging",
          account_label: "Coding Agent (Local logs)",
          sessions_count: jsonlFiles.length,
          prompts_count: totalTurns,
          tokens_estimated: realTokens,
          context_budget_tokens: 64000,
          sync_enabled: true,
          last_synced_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };
        setUploadStatus(
          `Scanned ${jsonlFiles.length} session log(s): ${totalTurns.toLocaleString()} messages, ${realTokens.toLocaleString()} tokens.`
        );
        onMergeSyncedAccounts([agentAccount]);
      } else {
        const { account, insights } = await parseAIExportFile(files[0]);
        setUploadStatus(
          `Parsed ${account.sessions_count} chats (${account.prompts_count} questions) locally on your device.`
        );
        onMergeSyncedAccounts([account], insights);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not read that export file."
      );
    } finally {
      setUploadBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12 items-start">
      {/* Primary Unified Flow: See your AIwrapped from Any AI */}
      <div className="lg:col-span-7 rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">
            See your AIwrapped from Any AI
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-[46ch]">
            Copy our prompt, paste it into ChatGPT, Claude, Gemini, or any AI, and paste the reply
            back.
          </p>
        </div>

        {/* Step 1: 1-Tap AI Launchers + Copy Prompt */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-zinc-300">
            1. Tap your AI to open it with the prompt ready:
          </p>
          <div className="flex flex-wrap gap-2">
            {AI_LAUNCHERS.map((launcher) => (
              <motion.button
                key={launcher.id}
                type="button"
                onClick={() => handleLaunchAI(launcher)}
                whileTap={{ scale: 0.97 }}
                transition={springSnappy}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white hover:text-[#0D0D0F] transition-colors"
              >
                <span>{launcher.name}</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            onClick={handleCopyMemoryPrompt}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
          >
            {promptCopied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {promptCopied ? "Copied! Now paste in your AI" : "1. Copy AIwrapped prompt"}
          </motion.button>

          <button
            type="button"
            onClick={() => setShowPromptPreview((v) => !v)}
            className="rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors"
          >
            {showPromptPreview ? "Hide prompt" : "View prompt"}
          </button>
        </div>

        <p className="text-[11px] text-zinc-400">
          Tip: Turn on <span className="text-zinc-200 font-medium">Thinking / Extended Thinking</span> in your AI before pasting so it searches back to January.
        </p>

        {showPromptPreview && (
          <pre className="max-h-52 overflow-auto rounded-xl border border-white/[0.08] bg-[#0D0D0F] p-4 font-mono text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap">
            {AIWRAPPED_MEMORY_PROMPT}
          </pre>
        )}

        {/* Step 2: Paste Reply */}
        <div className="space-y-3">
          {returnHighlight && lastLaunchedAI && (
            <p className="text-xs font-semibold text-emerald-300">
              Back from {lastLaunchedAI}? Paste the reply here
            </p>
          )}
          <textarea
            ref={replyTextareaRef}
            rows={5}
            value={memoryReply}
            onChange={(e) => {
              setMemoryReply(e.target.value);
              if (returnHighlight) setReturnHighlight(false);
            }}
            placeholder="2. Paste your AI's reply here (you can repeat this for multiple AIs)..."
            className={`w-full rounded-2xl border bg-[#0D0D0F] p-4 font-mono text-[16px] md:text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors ${
              returnHighlight
                ? "border-emerald-400/70 ring-2 ring-emerald-400/25"
                : "border-white/[0.10] focus:border-white/30"
            }`}
          />

          <motion.button
            type="button"
            onClick={handleImportMemoryReply}
            disabled={!memoryReply.trim() || busy}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 disabled:opacity-35 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            Generate my 2026 AIwrapped
          </motion.button>
        </div>

        {memoryStatus && (
          <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {memoryStatus}
          </p>
        )}
        {memoryError && (
          <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {memoryError}
          </p>
        )}

        {/* Subtle Unified File Upload + Sidebar Booster */}
        <div className="border-t border-white/[0.08] pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
            <button
              type="button"
              onClick={() => setShowSidebarBooster((v) => !v)}
              className="text-left text-zinc-300 hover:text-white underline underline-offset-4 transition-colors"
            >
              {showSidebarBooster
                ? "Hide sidebar booster"
                : "AI missed January or undercounted? Paste scrolled sidebar titles"}
            </button>
            <label className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-zinc-300 cursor-pointer transition-colors">
              {uploadBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploadBusy ? "Reading on device..." : "Upload .json, .zip, or .jsonl"}</span>
              <input
                type="file"
                multiple
                accept=".json,.zip,.jsonl,application/json,application/zip"
                onChange={handleExportFiles}
                disabled={uploadBusy}
                className="hidden"
              />
            </label>
          </div>

          {showSidebarBooster && (
            <div className="rounded-2xl border border-white/[0.10] bg-black/40 p-4 space-y-2.5">
              <p className="text-[11px] text-zinc-400">
                Scroll your ChatGPT/Claude sidebar down to January, select &amp; copy the titles, and paste here to recover missed months and real thread counts.
              </p>
              <textarea
                rows={4}
                value={sidebarText}
                onChange={(e) => setSidebarText(e.target.value)}
                placeholder="Paste copied sidebar titles (e.g. January, February, March)..."
                className="w-full rounded-xl border border-white/[0.10] bg-[#0D0D0F] p-3 font-mono text-[16px] md:text-xs text-white placeholder-zinc-500 focus:border-white/30 focus:outline-none"
              />
              <button
                type="button"
                disabled={!sidebarText.trim() || busy}
                onClick={() => {
                  setMemoryError(null);
                  try {
                    const { account, insights } = parseSidebarTranscript(sidebarText);
                    setMemoryStatus(
                      `Recovered ${account.sessions_count} sidebar threads (${account.prompts_count.toLocaleString()} est. questions).`
                    );
                    setSidebarText("");
                    setShowSidebarBooster(false);
                    onMergeSyncedAccounts([account], insights);
                  } catch (err) {
                    setMemoryError(
                      err instanceof Error ? err.message : "Could not parse sidebar titles."
                    );
                  }
                }}
                className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 disabled:opacity-35"
              >
                Merge sidebar history
              </button>
            </div>
          )}
        </div>

        {uploadStatus && (
          <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {uploadStatus}
          </p>
        )}
        {uploadError && (
          <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {uploadError}
          </p>
        )}
      </div>

      {/* Right Column: Clean Single-Layer Imported AIs List */}
      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h3 className="text-sm font-semibold text-white">Added to your 2026 story</h3>
          <span className="font-mono text-xs text-zinc-500">{accounts.length} total</span>
        </div>

        {accounts.length === 0 ? (
          <div className="py-10 space-y-4">
            <p className="text-sm font-medium text-white">No AI replies pasted yet</p>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[38ch]">
              Paste a reply from one AI or combine replies from ChatGPT, Claude, Gemini, and coding
              agents into one story.
            </p>
            <button
              type="button"
              onClick={onPreviewDemo}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.08] active:scale-[0.98] transition"
            >
              Preview demo story
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {accounts.map((acc, idx) => {
              const isEditing = editingId === acc.id;
              return (
                <div key={acc.id} className="py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-zinc-500 w-4">{idx + 1}</span>
                        <span className="text-sm font-semibold text-white truncate">
                          {acc.account_label}
                        </span>
                        <span className="rounded-md bg-white/[0.07] px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                          {acc.tier === "free" ? "Free" : "Paid"}
                        </span>
                      </div>
                      <p className="mt-1 pl-6 text-xs text-zinc-400">
                        {acc.sessions_count > 0 || acc.prompts_count > 0
                          ? `${acc.sessions_count.toLocaleString()} chats · ${acc.prompts_count.toLocaleString()} questions`
                          : acc.purpose || "Imported from AI memory"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onUpdateAccountCounts && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingId(null);
                            } else {
                              setEditingId(acc.id);
                              setEditSessions(String(acc.sessions_count || 120));
                              setEditPrompts(String(acc.prompts_count || 2000));
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:border-white/30 hover:text-white transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                          {isEditing ? "Cancel" : "Fix count"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteAccount(acc.id)}
                        disabled={busy}
                        aria-label={`Remove ${acc.account_label}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/[0.10] px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-rose-400/40 hover:text-rose-300 transition-colors shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {isEditing && onUpdateAccountCounts && (
                    <div className="ml-6 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2.5">
                      <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        Chats
                        <input
                          type="number"
                          min={1}
                          value={editSessions}
                          onChange={(e) => setEditSessions(e.target.value)}
                          className="w-20 rounded-lg border border-white/15 bg-[#0D0D0F] px-2 py-1 font-mono text-[16px] md:text-xs text-white focus:border-white/40 focus:outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        Questions
                        <input
                          type="number"
                          min={1}
                          value={editPrompts}
                          onChange={(e) => setEditPrompts(e.target.value)}
                          className="w-24 rounded-lg border border-white/15 bg-[#0D0D0F] px-2 py-1 font-mono text-[16px] md:text-xs text-white focus:border-white/40 focus:outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const p = Number(editPrompts) || acc.prompts_count || 2000;
                          const s = Number(editSessions) || acc.sessions_count || 120;
                          onUpdateAccountCounts(acc.id, p, s);
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-white px-3 py-1 text-[11px] font-semibold text-[#0D0D0F] hover:bg-zinc-200"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
