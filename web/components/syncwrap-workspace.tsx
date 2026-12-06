"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LogOut,
  Sparkles,
  Terminal,
  Users,
  AlertCircle,
  Layers,
  Bot,
  MessageSquareText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { springFluid } from "@/lib/motion";
import type {
  AIAccount,
  CapsuleCategory,
  CompiledSyncPayload,
  ContextCapsule,
  ExperienceMode,
  ProviderId,
  TierType,
  WrappedReportPayload,
} from "@/lib/types";
import { WrappedDeck } from "./wrapped-deck";
import { AccountsPanel } from "./accounts-panel";
import { SyncCompilerPanel } from "./sync-compiler-panel";
import { ConversationsPanel, type ImportedConversation } from "./conversations-panel";

type TabId = "wrapped" | "conversations" | "accounts" | "sync";

export function SyncWrapWorkspace() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [importing, setImporting] = useState(false);
  const [generatingWrapped, setGeneratingWrapped] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userEmail, setUserEmail] = useState<string>("");
  const [userId, setUserId] = useState<string>("");
  const [accessToken, setAccessToken] = useState<string>("");
  const [mode, setMode] = useState<ExperienceMode>("everyday");
  const [activeTab, setActiveTab] = useState<TabId>("wrapped");

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [capsules, setCapsules] = useState<ContextCapsule[]>([]);
  const [conversations, setConversations] = useState<ImportedConversation[]>([]);
  const [wrappedReport, setWrappedReport] = useState<WrappedReportPayload | null>(null);
  const [compiledSync, setCompiledSync] = useState<CompiledSyncPayload | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  const loadWorkspace = useCallback(async () => {
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.replace("/login");
        return;
      }

      setUserId(session.user.id);
      setUserEmail(session.user.email ?? "");
      setAccessToken(session.access_token);

      const [profileRes, accountsRes, capsulesRes, wrappedRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("experience_mode")
          .eq("id", session.user.id)
          .maybeSingle(),
        supabase.from("ai_accounts").select("*").order("prompts_count", { ascending: false }),
        supabase.from("context_capsules").select("*").order("priority", { ascending: false }),
        supabase
          .from("wrapped_reports")
          .select("summary_payload")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (profileRes.data?.experience_mode) {
        setMode(profileRes.data.experience_mode as ExperienceMode);
      }
      if (accountsRes.data) setAccounts(accountsRes.data as AIAccount[]);
      if (capsulesRes.data) setCapsules(capsulesRes.data as ContextCapsule[]);
      if (wrappedRes.data?.summary_payload) {
        setWrappedReport(wrappedRes.data.summary_payload as WrappedReportPayload);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load your AI Wrapped.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function handleModeSwitch(nextMode: ExperienceMode) {
    setMode(nextMode);
    if (!userId) return;
    try {
      const supabase = createClient();
      await supabase.from("profiles").update({ experience_mode: nextMode }).eq("id", userId);
    } catch {
      // Non-blocking preference update
    }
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
      const supabase = createClient();
      const { data, error } = await supabase
        .from("ai_accounts")
        .insert({ user_id: userId, ...input })
        .select()
        .single();
      if (error) throw error;
      setAccounts((prev) => [data as AIAccount, ...prev]);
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
      const supabase = createClient();
      const { error } = await supabase.from("ai_accounts").delete().eq("id", id);
      if (error) throw error;
      setAccounts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not remove AI service.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedStarterMix() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const starter = [
        {
          user_id: userId,
          provider: "chatgpt",
          surface: "chat",
          tier: "paid",
          account_label: "ChatGPT (Reasoning & Learning)",
          sessions_count: 36,
          prompts_count: 240,
          tokens_estimated: 120000,
        },
        {
          user_id: userId,
          provider: "claude",
          surface: "chat",
          tier: "free",
          account_label: "Claude Free (Coding & Writing)",
          sessions_count: 24,
          prompts_count: 165,
          tokens_estimated: 78000,
        },
        {
          user_id: userId,
          provider: "gemini",
          surface: "chat",
          tier: "free",
          account_label: "Gemini (Research)",
          sessions_count: 18,
          prompts_count: 110,
          tokens_estimated: 62000,
        },
        {
          user_id: userId,
          provider: "deepseek",
          surface: "chat",
          tier: "free",
          account_label: "DeepSeek (Math & Logic)",
          sessions_count: 10,
          prompts_count: 68,
          tokens_estimated: 34000,
        },
      ];
      const { data, error } = await supabase.from("ai_accounts").insert(starter).select();
      if (error) throw error;
      setAccounts((prev) => [...(data as AIAccount[]), ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add starter mix.");
    } finally {
      setBusy(false);
    }
  }

  async function handleImportConversations(
    provider: ProviderId,
    items: Record<string, unknown>[]
  ) {
    setImporting(true);
    setErrorMsg(null);
    try {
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
      const summary = json.summary as {
        conversations_count: number;
        total_messages: number;
        total_tokens: number;
        top_topic: string;
        conversations: ImportedConversation[];
      };
      setConversations((prev) => [...summary.conversations, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not import conversations.");
    } finally {
      setImporting(false);
    }
  }

  async function handleCreateCapsule(input: {
    title: string;
    category: CapsuleCategory;
    priority: number;
    content: string;
  }) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("context_capsules")
        .insert({ user_id: userId, ...input })
        .select()
        .single();
      if (error) throw error;
      setCapsules((prev) => [data as ContextCapsule, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save note.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCapsule(id: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("context_capsules").delete().eq("id", id);
      if (error) throw error;
      setCapsules((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete note.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateWrapped() {
    setGeneratingWrapped(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${backendUrl}/api/v1/wrapped/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          mode,
          period_label: "2026 Wrapped",
          accounts: accounts.map((a) => ({
            provider: a.provider,
            surface: a.surface,
            tier: a.tier,
            account_label: a.account_label,
            sessions_count: a.sessions_count,
            prompts_count: a.prompts_count,
            tokens_estimated: a.tokens_estimated,
          })),
          capsules: capsules.map((c) => ({
            title: c.title,
            category: c.category,
            priority: c.priority,
            content: c.content,
            is_active: c.is_active,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.detail || "Wrapped generation failed.");
      const report = json.report as WrappedReportPayload;
      setWrappedReport(report);

      const supabase = createClient();
      await supabase.from("wrapped_reports").insert({
        user_id: userId,
        period_label: report.period_label,
        mode,
        archetype: report.archetype,
        headline: report.headline,
        summary_payload: report,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wrapped generation failed.");
    } finally {
      setGeneratingWrapped(false);
    }
  }

  async function handleCompileSync(
    targetProvider: ProviderId,
    targetTier: TierType,
    includeAgentFiles: boolean
  ) {
    setCompiling(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${backendUrl}/api/v1/sync/compile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          target_provider: targetProvider,
          target_tier: targetTier,
          mode,
          include_agent_files: includeAgentFiles,
          capsules: capsules.map((c) => ({
            title: c.title,
            category: c.category,
            priority: c.priority,
            content: c.content,
            is_active: c.is_active,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.detail || "Could not build summary.");
      const compiled = json.compiled as CompiledSyncPayload;
      setCompiledSync(compiled);

      const supabase = createClient();
      await supabase.from("sync_snapshots").insert({
        user_id: userId,
        target_provider: targetProvider,
        target_tier: targetTier,
        fit_score: compiled.fit_score,
        estimated_tokens: compiled.estimated_tokens,
        compiled_payload: compiled,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not build summary.");
    } finally {
      setCompiling(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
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
    { id: "wrapped", label: "AI Wrapped", icon: Sparkles },
    { id: "conversations", label: `Conversations (${conversations.length})`, icon: MessageSquareText },
    { id: "accounts", label: `AI Accounts (${accounts.length})`, icon: Bot },
    { id: "sync", label: `Notes (${capsules.length})`, icon: Layers },
  ];

  return (
    <main className="min-h-[100dvh] bg-[#FBF8F3] bg-paper-dots text-[#141416]">
      <header className="border-b border-[#E6E2DA] bg-[#FBF8F3]/85 backdrop-blur-xl sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-[#141416]">
                AIwrapped
              </span>
            </Link>
            <span className="hidden sm:inline text-xs text-[#D5CFC4]">/</span>
            <span className="hidden sm:inline font-mono text-xs text-[#6A6A6F]">{userEmail}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative inline-flex rounded-full border border-[#E6E2DA] bg-white p-1">
              {(["everyday", "technical"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeSwitch(m)}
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
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#6A6A6F] hover:text-[#141416] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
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

        {activeTab === "accounts" && (
          <AccountsPanel
            accounts={accounts}
            mode={mode}
            onCreateAccount={handleCreateAccount}
            onDeleteAccount={handleDeleteAccount}
            onSeedStarterMix={handleSeedStarterMix}
            busy={busy}
          />
        )}

        {activeTab === "sync" && (
          <SyncCompilerPanel
            capsules={capsules}
            mode={mode}
            compiled={compiledSync}
            compiling={compiling}
            onCreateCapsule={handleCreateCapsule}
            onDeleteCapsule={handleDeleteCapsule}
            onCompile={handleCompileSync}
            busy={busy}
          />
        )}
      </div>
    </main>
  );
}
