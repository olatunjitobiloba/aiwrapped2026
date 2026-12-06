"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Sparkles, Terminal, Users, AlertCircle, Layers, Bot } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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

type TabId = "wrapped" | "accounts" | "sync";

export function SyncWrapWorkspace() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [generatingWrapped, setGeneratingWrapped] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userEmail, setUserEmail] = useState<string>("");
  const [userId, setUserId] = useState<string>("");
  const [accessToken, setAccessToken] = useState<string>("");
  const [mode, setMode] = useState<ExperienceMode>("everyday");
  const [activeTab, setActiveTab] = useState<TabId>("wrapped");

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [capsules, setCapsules] = useState<ContextCapsule[]>([]);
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
        supabase
          .from("ai_accounts")
          .select("*")
          .order("prompts_count", { ascending: false }),
        supabase
          .from("context_capsules")
          .select("*")
          .order("priority", { ascending: false }),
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
      if (accountsRes.data) {
        setAccounts(accountsRes.data as AIAccount[]);
      }
      if (capsulesRes.data) {
        setCapsules(capsulesRes.data as ContextCapsule[]);
      }
      if (wrappedRes.data?.summary_payload) {
        setWrappedReport(wrappedRes.data.summary_payload as WrappedReportPayload);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load SyncWrap workspace."
      );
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
      await supabase
        .from("profiles")
        .update({ experience_mode: nextMode })
        .eq("id", userId);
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
        .insert({
          user_id: userId,
          ...input,
        })
        .select()
        .single();
      if (error) throw error;
      setAccounts((prev) => [data as AIAccount, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add AI account.");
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
      setErrorMsg(err instanceof Error ? err.message : "Could not remove AI account.");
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
          provider: "claude",
          surface: "chat",
          tier: "free",
          account_label: "Personal Claude Free",
          sessions_count: 28,
          prompts_count: 195,
          tokens_estimated: 88000,
        },
        {
          user_id: userId,
          provider: "chatgpt",
          surface: "chat",
          tier: "paid",
          account_label: "ChatGPT Plus",
          sessions_count: 22,
          prompts_count: 160,
          tokens_estimated: 92000,
        },
        {
          user_id: userId,
          provider: "gemini",
          surface: "chat",
          tier: "free",
          account_label: "Gemini Personal",
          sessions_count: 19,
          prompts_count: 140,
          tokens_estimated: 74000,
        },
        {
          user_id: userId,
          provider: "deepseek",
          surface: "chat",
          tier: "free",
          account_label: "DeepSeek Chat",
          sessions_count: 12,
          prompts_count: 85,
          tokens_estimated: 41000,
        },
        {
          user_id: userId,
          provider: "claude_code",
          surface: "coding_agent",
          tier: "paid",
          account_label: "Claude Code CLI",
          sessions_count: 34,
          prompts_count: 310,
          tokens_estimated: 290000,
        },
        {
          user_id: userId,
          provider: "antigravity",
          surface: "coding_agent",
          tier: "paid",
          account_label: "Antigravity IDE",
          sessions_count: 25,
          prompts_count: 240,
          tokens_estimated: 210000,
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
        .insert({
          user_id: userId,
          ...input,
        })
        .select()
        .single();
      if (error) throw error;
      setCapsules((prev) => [data as ContextCapsule, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save capsule.");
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
      setErrorMsg(err instanceof Error ? err.message : "Could not delete capsule.");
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
      if (!res.ok) {
        throw new Error(json?.detail || "Wrapped generation failed.");
      }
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
      if (!res.ok) {
        throw new Error(json?.detail || "Sync compilation failed.");
      }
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
      setErrorMsg(err instanceof Error ? err.message : "Sync compilation failed.");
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
      <main className="min-h-screen bg-slate-50 p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
          <div className="h-12 w-full rounded-xl bg-slate-200" />
          <div className="h-64 w-full rounded-2xl bg-slate-200" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">SyncWrap</span>
            </Link>
            <span className="hidden sm:inline text-xs text-slate-400">|</span>
            <span className="hidden sm:inline text-xs text-slate-500">{userEmail}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Dual Mode Toggle */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleModeSwitch("everyday")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === "everyday"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Everyday
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("technical")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === "technical"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                Dev &amp; Agent
              </button>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8 space-y-6">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("wrapped")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "wrapped"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            AI Wrapped
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("accounts")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "accounts"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Bot className="h-4 w-4" />
            AI Accounts ({accounts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sync")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "sync"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Layers className="h-4 w-4" />
            Memory &amp; Sync ({capsules.length})
          </button>
        </div>

        {activeTab === "wrapped" && (
          <WrappedDeck
            report={wrappedReport}
            loading={generatingWrapped}
            onGenerate={handleGenerateWrapped}
            hasAccounts={accounts.length > 0}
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
