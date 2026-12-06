"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Terminal,
  Users,
  AlertCircle,
  Bot,
  MessageSquareText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { springFluid } from "@/lib/motion";
import {
  PROVIDERS,
  type AIAccount,
  type ExperienceMode,
  type ProviderId,
  type TierType,
  type WrappedReportPayload,
} from "@/lib/types";
import { WrappedDeck } from "./wrapped-deck";
import { AccountsPanel } from "./accounts-panel";
import { ConversationsPanel, type ImportedConversation } from "./conversations-panel";
import { DevAgentPanel } from "./dev-agent-panel";

type TabId = "accounts" | "wrapped" | "conversations";

const STORAGE_ACCOUNTS_KEY = "aiwrapped_local_accounts_v1";
const STORAGE_CONVS_KEY = "aiwrapped_local_convs_v1";
const STORAGE_WRAPPED_KEY = "aiwrapped_local_report_v1";

function buildLocalWrappedReport(
  accounts: AIAccount[],
  mode: ExperienceMode
): WrappedReportPayload {
  const totalSessions = accounts.reduce((sum, a) => sum + a.sessions_count, 0);
  const totalPrompts = accounts.reduce((sum, a) => sum + a.prompts_count, 0);
  const totalTokens = accounts.reduce((sum, a) => sum + a.tokens_estimated, 0);
  const hoursSaved = Number((totalPrompts * 0.08).toFixed(1));

  const sorted = [...accounts].sort((a, b) => b.prompts_count - a.prompts_count);
  const top = sorted[0];
  const topProvider =
    PROVIDERS.find((p) => p.id === top?.provider)?.name ?? "None yet";
  const topTier = top?.tier ?? "free";

  const denom = Math.max(1, totalPrompts);
  const providerBreakdown = sorted.map((a) => ({
    provider: a.provider,
    display_name: PROVIDERS.find((p) => p.id === a.provider)?.name ?? a.provider,
    surface: a.surface,
    tier: a.tier,
    account_label: a.account_label,
    prompts_count: a.prompts_count,
    sessions_count: a.sessions_count,
    share_pct: Number(((a.prompts_count / denom) * 100).toFixed(1)),
  }));

  const freePrompts = accounts
    .filter((a) => a.tier === "free")
    .reduce((sum, a) => sum + a.prompts_count, 0);
  const paidPrompts = accounts
    .filter((a) => a.tier !== "free")
    .reduce((sum, a) => sum + a.prompts_count, 0);

  const codingAgents = providerBreakdown.filter((p) => p.surface === "coding_agent");
  const archetype =
    codingAgents.length >= 2 && mode === "technical"
      ? "The Multi-Agent Builder"
      : accounts.length >= 3
      ? "The Curious Explorer"
      : "The Focused Thinker";

  return {
    period_label: "2026 AIwrapped",
    mode,
    archetype,
    archetype_tagline:
      "You use different AI accounts for what they do best: learning, writing, and building.",
    headline: `2026 AIwrapped: ${archetype}`,
    top_provider: topProvider,
    top_tier: topTier,
    total_sessions: totalSessions,
    total_prompts: totalPrompts,
    total_tokens: totalTokens,
    hours_saved: hoursSaved,
    tier_note: `${freePrompts} Free prompts and ${paidPrompts} Paid prompts across ${accounts.length} account(s).`,
    provider_breakdown: providerBreakdown,
    coding_agents: codingAgents,
    slides: [
      {
        id: "archetype",
        title: "Your AI Persona",
        stat: archetype,
        subtitle: "Across all the emails and AI services you added this year.",
        accent: "indigo",
      },
      {
        id: "top_ai",
        title: "Your #1 AI",
        stat: `${topProvider} (${topTier})`,
        subtitle: `${totalPrompts.toLocaleString()} prompts across ${accounts.length} account(s), saving ~${hoursSaved} hours.`,
        accent: "violet",
      },
      {
        id: "tier_split",
        title: "Free vs Paid",
        stat: `${freePrompts} Free · ${paidPrompts} Paid`,
        subtitle: "Your mix across free and paid plans.",
        accent: "emerald",
      },
      {
        id: "accounts_total",
        title: "Total Sessions",
        stat: `${totalSessions.toLocaleString()} chats`,
        subtitle: "All your AI accounts brought into one yearly story.",
        accent: "amber",
      },
    ],
    share_card_text: `My 2026 AIwrapped\nPersona: ${archetype}\nTop AI: ${topProvider} (${topTier})\n${totalPrompts} prompts | ${totalSessions} sessions | ~${hoursSaved} hrs saved`,
  };
}

export function SyncWrapWorkspace() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [generatingWrapped, setGeneratingWrapped] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [mode, setMode] = useState<ExperienceMode>("everyday");
  const [activeTab, setActiveTab] = useState<TabId>("accounts");

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [conversations, setConversations] = useState<ImportedConversation[]>([]);
  const [wrappedReport, setWrappedReport] = useState<WrappedReportPayload | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  const loadWorkspace = useCallback(async () => {
    setErrorMsg(null);
    try {
      // Load local no-login state first so anyone can use AIwrapped immediately
      const localAccountsRaw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      const localConvsRaw = localStorage.getItem(STORAGE_CONVS_KEY);
      const localWrappedRaw = localStorage.getItem(STORAGE_WRAPPED_KEY);
      if (localAccountsRaw) setAccounts(JSON.parse(localAccountsRaw) as AIAccount[]);
      if (localConvsRaw) setConversations(JSON.parse(localConvsRaw) as ImportedConversation[]);
      if (localWrappedRaw) setWrappedReport(JSON.parse(localWrappedRaw) as WrappedReportPayload);

      // Optional Supabase hydration if user previously signed in
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          setUserId(session.user.id);
          setAccessToken(session.access_token);
          const { data: accountsData } = await supabase
            .from("ai_accounts")
            .select("*")
            .order("prompts_count", { ascending: false });
          if (accountsData && accountsData.length > 0) {
            setAccounts(accountsData as AIAccount[]);
          }
        }
      }
    } catch {
      // Keep local workspace usable even if env vars are absent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function persistLocalAccounts(next: AIAccount[]) {
    setAccounts(next);
    localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(next));
  }

  async function handleCreateAccount(input: {
    provider: ProviderId;
    surface: "chat" | "coding_agent";
    tier: TierType;
    account_label: string;
    sessions_count: number;
    prompts_count: number;
    tokens_estimated: number;
  }) {
    setBusy(true);
    setErrorMsg(null);
    try {
      if (userId) {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("ai_accounts")
          .insert({ user_id: userId, ...input })
          .select()
          .single();
        if (error) throw error;
        persistLocalAccounts([data as AIAccount, ...accounts]);
      } else {
        const localRow: AIAccount = {
          id: crypto.randomUUID(),
          user_id: "guest",
          ...input,
          context_budget_tokens: 8000,
          sync_enabled: true,
          last_synced_at: null,
          created_at: new Date().toISOString(),
        };
        persistLocalAccounts([localRow, ...accounts]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add AI service.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount(id: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      if (userId) {
        const supabase = createClient();
        await supabase.from("ai_accounts").delete().eq("id", id);
      }
      persistLocalAccounts(accounts.filter((a) => a.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not remove AI service.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedStarterMix() {
    setBusy(true);
    setErrorMsg(null);
    const starter: AIAccount[] = [
      {
        id: crypto.randomUUID(),
        user_id: userId ?? "guest",
        provider: "chatgpt",
        surface: "chat",
        tier: "paid",
        account_label: "ChatGPT (alex@gmail.com)",
        sessions_count: 36,
        prompts_count: 240,
        tokens_estimated: 120000,
        context_budget_tokens: 64000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
      {
        id: crypto.randomUUID(),
        user_id: userId ?? "guest",
        provider: "claude",
        surface: "chat",
        tier: "free",
        account_label: "Claude (alex.dev@gmail.com)",
        sessions_count: 24,
        prompts_count: 165,
        tokens_estimated: 78000,
        context_budget_tokens: 6000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
      {
        id: crypto.randomUUID(),
        user_id: userId ?? "guest",
        provider: "gemini",
        surface: "chat",
        tier: "free",
        account_label: "Gemini (alex@gmail.com)",
        sessions_count: 18,
        prompts_count: 110,
        tokens_estimated: 62000,
        context_budget_tokens: 32000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
      {
        id: crypto.randomUUID(),
        user_id: userId ?? "guest",
        provider: "deepseek",
        surface: "chat",
        tier: "free",
        account_label: "DeepSeek (alex.dev@gmail.com)",
        sessions_count: 10,
        prompts_count: 68,
        tokens_estimated: 34000,
        context_budget_tokens: 32000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
    ];
    persistLocalAccounts([...starter, ...accounts]);
    setBusy(false);
  }

  async function handleImportConversations(
    provider: ProviderId,
    items: Record<string, unknown>[]
  ) {
    setImporting(true);
    setErrorMsg(null);
    try {
      if (accessToken) {
        const res = await fetch(`${backendUrl}/api/v1/import/conversations`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ provider, items }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.detail || "Import failed.");
        const next = [...(json.summary.conversations as ImportedConversation[]), ...conversations];
        setConversations(next);
        localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(next));
      } else {
        const parsed: ImportedConversation[] = items.slice(0, 200).map((item, idx) => {
          const title = String(item.title || item.name || `Chat ${idx + 1}`).slice(0, 120);
          const snippet = String(item.snippet || item.prompt || title).slice(0, 200);
          const lower = `${title} ${snippet}`.toLowerCase();
          const topic =
            lower.includes("code") || lower.includes("bug") || lower.includes("api")
              ? "Coding & Debugging"
              : lower.includes("explain") || lower.includes("learn") || lower.includes("why")
              ? "Reasoning & Learning"
              : lower.includes("write") || lower.includes("email") || lower.includes("draft")
              ? "Writing & Strategy"
              : "General & Everyday";
          return {
            provider,
            title,
            topic,
            messages_count: Number(item.turns || 6),
            tokens_estimated: Number(item.turns || 6) * 350,
            snippet,
          };
        });
        const next = [...parsed, ...conversations];
        setConversations(next);
        localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(next));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not import conversations.");
    } finally {
      setImporting(false);
    }
  }

  async function handleGenerateWrapped() {
    setGeneratingWrapped(true);
    setErrorMsg(null);
    try {
      let report: WrappedReportPayload;
      if (accessToken) {
        const res = await fetch(`${backendUrl}/api/v1/wrapped/generate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            mode,
            period_label: "2026 AIwrapped",
            accounts: accounts.map((a) => ({
              provider: a.provider,
              surface: a.surface,
              tier: a.tier,
              account_label: a.account_label,
              sessions_count: a.sessions_count,
              prompts_count: a.prompts_count,
              tokens_estimated: a.tokens_estimated,
            })),
            capsules: [],
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.detail || "Wrapped generation failed.");
        report = json.report as WrappedReportPayload;
      } else {
        report = buildLocalWrappedReport(accounts, mode);
      }
      setWrappedReport(report);
      localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(report));
      setActiveTab("wrapped");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wrapped generation failed.");
    } finally {
      setGeneratingWrapped(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-[100dvh] bg-[#FBF8F3] p-6 sm:p-10">
        <div className="mx-auto max-w-[1320px] space-y-6 animate-pulse">
          <div className="h-12 w-full rounded-xl bg-[#EFECE6]" />
          <div className="h-64 w-full rounded-2xl bg-[#EFECE6]" />
        </div>
      </main>
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof Sparkles }> = [
    { id: "accounts", label: `1. Add Emails & AIs (${accounts.length})`, icon: Bot },
    { id: "wrapped", label: "2. My AIwrapped", icon: Sparkles },
    { id: "conversations", label: `3. Conversations (${conversations.length})`, icon: MessageSquareText },
  ];

  return (
    <main className="min-h-[100dvh] bg-[#FBF8F3] bg-paper-dots text-[#141416]">
      <header className="border-b border-[#E6E2DA] bg-[#FBF8F3]/85 backdrop-blur-xl sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-[#141416]">
              AIwrapped
            </span>
            <span className="font-mono text-[11px] text-[#6A6A6F]">/ No login needed</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative inline-flex rounded-full border border-[#E6E2DA] bg-white p-1">
              {(["everyday", "technical"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active ? "text-white" : "text-[#6A6A6F] hover:text-[#141416]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="workspace-mode-pill"
                        transition={springFluid}
                        className="absolute inset-0 -z-10 rounded-full bg-[#141416]"
                      />
                    )}
                    {m === "everyday" ? (
                      <Users className="h-3.5 w-3.5" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" />
                    )}
                    {m === "everyday" ? "Everyday" : "Dev & Agent"}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleGenerateWrapped}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E25436] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#cf482c] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate AIwrapped
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-8 space-y-8">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="relative inline-flex flex-wrap gap-1 rounded-full border border-[#E6E2DA] bg-white p-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active ? "text-white" : "text-[#6A6A6F] hover:text-[#141416]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-tab-pill"
                    transition={springFluid}
                    className="absolute inset-0 -z-10 rounded-full bg-[#E25436]"
                  />
                )}
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "accounts" && mode === "everyday" && (
          <AccountsPanel
            accounts={accounts.filter((a) => a.surface === "chat")}
            onCreateAccount={handleCreateAccount}
            onDeleteAccount={handleDeleteAccount}
            onSeedStarterMix={handleSeedStarterMix}
            busy={busy}
          />
        )}

        {activeTab === "accounts" && mode === "technical" && (
          <DevAgentPanel
            accounts={accounts}
            onAddAgentAccount={handleCreateAccount}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {activeTab === "wrapped" && (
          <WrappedDeck
            report={wrappedReport}
            loading={generatingWrapped}
            onGenerate={handleGenerateWrapped}
            hasAccounts={accounts.length > 0}
          />
        )}

        {activeTab === "conversations" && (
          <ConversationsPanel
            conversations={conversations}
            importing={importing}
            onImportConversations={handleImportConversations}
          />
        )}
      </div>
    </main>
  );
}
