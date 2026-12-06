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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { springFluid } from "@/lib/motion";
import {
  PROVIDERS,
  isPaidOnlyProvider,
  type AIAccount,
  type ExperienceMode,
  type ProviderId,
  type TierType,
  type WrappedReportPayload,
} from "@/lib/types";
import { WrappedDeck } from "./wrapped-deck";
import { AccountsPanel } from "./accounts-panel";
import { DevAgentPanel } from "./dev-agent-panel";
import { ChromaShaderCanvas } from "./chroma-shader-canvas";

type TabId = "accounts" | "wrapped";

const STORAGE_ACCOUNTS_KEY = "aiwrapped_local_accounts_v1";
const STORAGE_WRAPPED_KEY = "aiwrapped_local_report_v1";

function buildLocalWrappedReport(
  accounts: AIAccount[],
  mode: ExperienceMode,
  realInsights?: Partial<WrappedReportPayload> | null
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

  const totalPaidMonths = accounts.reduce(
    (sum, a) => sum + (a.paid_months ?? (a.tier === "free" ? 0 : 12)),
    0
  );
  const totalFreeMonths = Math.max(0, accounts.length * 12 - totalPaidMonths);
  const freePrompts = accounts.reduce((sum, a) => {
    const pm = a.paid_months ?? (a.tier === "free" ? 0 : 12);
    return sum + Math.round(a.prompts_count * ((12 - pm) / 12));
  }, 0);
  const paidPrompts = Math.max(0, totalPrompts - freePrompts);

  const codingAgents = providerBreakdown.filter((p) => p.surface === "coding_agent");
  const archetype =
    realInsights?.archetype ||
    (codingAgents.length >= 2 && mode === "technical"
      ? "The Multi-Agent Builder"
      : accounts.length >= 3
      ? "The Curious Explorer"
      : "The Focused Thinker");

  const topPurposes =
    realInsights?.top_purposes?.length
      ? realInsights.top_purposes
      : mode === "technical"
      ? [
          { label: "Coding & Debugging", pct: 58 },
          { label: "Architecture & Planning", pct: 24 },
          { label: "Code Review & Tests", pct: 18 },
        ]
      : [
          { label: "Learning & Explaining", pct: 44 },
          { label: "Writing & Emails", pct: 28 },
          { label: "Work & Brainstorming", pct: 18 },
          { label: "Everyday Quick Answers", pct: 10 },
        ];

  const peakWindow =
    realInsights?.golden_hour ||
    (mode === "technical" ? "10:30 PM to 1:00 AM" : "8:00 PM to 10:30 PM");
  const longestStreakDays =
    realInsights?.longest_streak_days ||
    Math.min(45, Math.max(7, Math.round(totalSessions / 2) + 5));
  const favoriteDay = realInsights?.favorite_day || "Thursday";
  const biggestDay = realInsights?.biggest_day || "October 14";
  const overusedPhrase = realInsights?.overused_phrase || "Make it simpler";
  const repeatedCorrection =
    realInsights?.repeated_correction || "No, that's not what I meant";
  const timeMachine =
    realInsights?.time_machine ||
    "A year ago: quick one-off questions. Now: running multi-step projects end to end.";
  const bookTitle =
    realInsights?.book_title ||
    "Hours Spent Building Things That Were Supposed to Save Me Hours";
  const clubName = realInsights?.club_name || "Late Night Builders Club";
  const discography = realInsights?.discography?.length
    ? realInsights.discography
    : ["AIwrapped 2026", "Personal workflows", "Daily learning notes"];
  const abandonedProject =
    realInsights?.abandoned_project || "That one weekend automation you swore you'd finish";

  const latestBedtime = realInsights?.latest_bedtime || "02:18 AM";
  const correctionCount = realInsights?.correction_count ?? Math.max(8, Math.round(totalPrompts * 0.09));
  const topPhrases = realInsights?.top_phrases?.length
    ? realInsights.top_phrases
    : [overusedPhrase, "step by step", "make it cleaner"];

  const totalSpendUsd = Number(
    accounts.reduce((sum, a) => sum + (a.spend_usd ?? 0), 0).toFixed(2)
  );
  const verifiedAccountsCount = accounts.filter(
    (a) => a.verified_source === "export" || a.verified_source === "extension"
  ).length;

  const monthlyActivity = new Array<number>(12).fill(0);
  if (realInsights?.monthly_activity && realInsights.monthly_activity.length === 12) {
    for (let i = 0; i < 12; i++) monthlyActivity[i] += realInsights.monthly_activity[i] ?? 0;
  } else {
    for (const acc of accounts) {
      if (acc.monthly_activity && acc.monthly_activity.length === 12) {
        for (let i = 0; i < 12; i++) monthlyActivity[i] += acc.monthly_activity[i] ?? 0;
      }
    }
  }
  const hasAnyMonthly = monthlyActivity.some((v) => v > 0);
  const finalMonthly = hasAnyMonthly
    ? monthlyActivity
    : [1, 2, 3, 2, 4, 3, 5, 4, 6, 8, 7, 5];

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  let peakMonthIdx = 9;
  let peakMonthVal = -1;
  for (let i = 0; i < 12; i++) {
    if (finalMonthly[i] > peakMonthVal) {
      peakMonthVal = finalMonthly[i];
      peakMonthIdx = i;
    }
  }
  const peakMonth = realInsights?.peak_month || MONTH_NAMES[peakMonthIdx] || "October";

  const earliestDates = accounts
    .map((a) => a.first_seen_date)
    .filter((d): d is string => Boolean(d))
    .sort();
  const firstSeenLabel = earliestDates[0] || "2026";

  const freeAccountsCount = accounts.filter((a) => a.tier === "free").length;
  const paidAccountsCount = accounts.filter((a) => a.tier !== "free").length;
  const tierMixStat =
    totalSpendUsd > 0
      ? `$${totalSpendUsd} spent`
      : totalPrompts > 0
      ? `${freePrompts} Free · ${paidPrompts} Paid`
      : `${freeAccountsCount} Free · ${paidAccountsCount} Paid`;
  const tierMixDetail =
    totalPrompts > 0
      ? `${totalPrompts.toLocaleString()} questions · about ${hoursSaved} hours saved`
      : "Quick pick mode (upload an export for exact counts)";

  const spendSummaryLine =
    totalSpendUsd > 0
      ? `$${totalSpendUsd} spent across ${totalPaidMonths} paid month(s) and ${totalFreeMonths} free month(s).`
      : `${freeAccountsCount} Free account(s) and ${paidAccountsCount} Paid account(s) connected.`;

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
    peak_window: peakWindow,
    longest_streak_days: longestStreakDays,
    golden_hour: peakWindow,
    latest_bedtime: latestBedtime,
    correction_count: correctionCount,
    top_phrases: topPhrases,
    favorite_day: favoriteDay,
    biggest_day: biggestDay,
    overused_phrase: overusedPhrase,
    repeated_correction: repeatedCorrection,
    time_machine: timeMachine,
    discography,
    abandoned_project: abandonedProject,
    book_title: bookTitle,
    club_name: clubName,
    top_purposes: topPurposes,
    total_spend_usd: totalSpendUsd,
    verified_accounts_count: verifiedAccountsCount,
    monthly_activity: finalMonthly,
    first_seen_label: firstSeenLabel,
    peak_month: peakMonth,
    tier_note: spendSummaryLine,
    provider_breakdown: providerBreakdown,
    coding_agents: codingAgents,
    slides: [
      {
        id: "archetype",
        title: "01 · Your 2026 AI Persona",
        setupLine: "We looked at how you leaned on AI all year...",
        stat: archetype,
        subtitle: `Welcome to the ${clubName}.`,
        detail: `${accounts.length} AI account(s) connected`,
        accent: "indigo",
      },
      {
        id: "top_ai",
        title: "02 · Golden Hour & Latest Bedtime",
        setupLine: "One AI showed up more than any other...",
        stat: topProvider,
        subtitle: `Peak at ${peakWindow} on ${favoriteDay}s. Latest late-night chat: ${latestBedtime}.`,
        detail: tierMixDetail,
        accent: "violet",
      },
      {
        id: "phrases",
        title: "03 · Your Top Habit",
        setupLine: "You didn't just ask once and leave...",
        stat: `"${topPhrases[0]}"`,
        subtitle: `Top 3: ${topPhrases.join(", ")}. You corrected AI ${correctionCount} times.`,
        detail: `Peak month: ${peakMonth}`,
        accent: "emerald",
      },
      {
        id: "time_machine",
        title: "04 · Time Machine",
        setupLine: "Compare January you to today...",
        stat: "Then vs. Now",
        subtitle: timeMachine,
        detail: `${longestStreakDays}-day longest streak`,
        accent: "amber",
      },
      {
        id: "discography",
        title: "05 · Most Ambitious Side Project",
        setupLine: "Every builder has at least one...",
        stat: abandonedProject,
        subtitle: `Things you worked on: ${discography.join(", ")}.`,
        detail: `${discography.length} highlights from this year`,
        accent: "indigo",
      },
      {
        id: "tier_split",
        title: "06 · Free vs Paid Mix",
        setupLine: "How you balanced free and paid plans...",
        stat: tierMixStat,
        subtitle: spendSummaryLine,
        detail: `${accounts.length} AI account(s) tracked`,
        accent: "violet",
      },
      {
        id: "collage",
        title: "07 · 2026 Summary Poster",
        setupLine: "If your 2026 AI life were a book title...",
        stat: `"${bookTitle}"`,
        subtitle: `${archetype} · Top AI: ${topProvider}`,
        detail: "Tap Share this story to save your 9:16 PNG",
        accent: "amber",
      },
    ],
    share_card_text: `My 2026 AIwrapped\nBook Title: "${bookTitle}"\nPersona: ${archetype} (${clubName})\nTop AI: ${topProvider} | Peak Month: ${peakMonth}\n${totalPrompts} questions | about ${hoursSaved} hrs saved${totalSpendUsd > 0 ? ` | $${totalSpendUsd} spent` : ""}`,
  };
}

export function SyncWrapWorkspace() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [generatingWrapped, setGeneratingWrapped] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [mode, setMode] = useState<ExperienceMode>("everyday");
  const [activeTab, setActiveTab] = useState<TabId>("accounts");

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [realInsights, setRealInsights] = useState<Partial<WrappedReportPayload> | null>(null);
  const [wrappedReport, setWrappedReport] = useState<WrappedReportPayload | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  const loadWorkspace = useCallback(async () => {
    setErrorMsg(null);
    try {
      const isDemo =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("demo") === "1";

      if (isDemo) {
        const demoAccounts: AIAccount[] = [
          {
            id: "demo-1",
            user_id: "demo",
            provider: "chatgpt",
            surface: "chat",
            tier: "paid",
            paid_months: 3,
            account_label: "ChatGPT (demo@gmail.com)",
            sessions_count: 68,
            prompts_count: 540,
            tokens_estimated: 226800,
            context_budget_tokens: 64000,
            sync_enabled: true,
            last_synced_at: null,
            created_at: new Date().toISOString(),
          },
          {
            id: "demo-2",
            user_id: "demo",
            provider: "claude",
            surface: "chat",
            tier: "free",
            paid_months: 0,
            account_label: "Claude (demo.dev@gmail.com)",
            sessions_count: 42,
            prompts_count: 315,
            tokens_estimated: 132300,
            context_budget_tokens: 6000,
            sync_enabled: true,
            last_synced_at: null,
            created_at: new Date().toISOString(),
          },
          {
            id: "demo-3",
            user_id: "demo",
            provider: "gemini",
            surface: "chat",
            tier: "free",
            paid_months: 0,
            account_label: "Gemini (demo@gmail.com)",
            sessions_count: 25,
            prompts_count: 165,
            tokens_estimated: 69300,
            context_budget_tokens: 32000,
            sync_enabled: true,
            last_synced_at: null,
            created_at: new Date().toISOString(),
          },
        ];
        const demoInsights: Partial<WrappedReportPayload> = {
          golden_hour: "11:15 PM",
          latest_bedtime: "02:41 AM",
          favorite_day: "Thursday",
          biggest_day: "October 14",
          correction_count: 37,
          top_phrases: ["make it simpler", "step by step", "try again"],
          overused_phrase: "make it simpler",
          repeated_correction: "no, that's not what I meant",
          abandoned_project: "Weekend Crypto Tax Bot",
          book_title: "Hours Spent Building Things That Were Supposed to Save Me Hours",
          club_name: "2 AM Builders Club",
          discography: ["AIwrapped 2026", "Newsletter Summarizer", "Study Flashcards"],
        };
        setAccounts(demoAccounts);
        setRealInsights(demoInsights);
        setWrappedReport(buildLocalWrappedReport(demoAccounts, "everyday", demoInsights));
        setActiveTab("wrapped");
        setLoading(false);
        return;
      }

      // Load local no-login state first with safe array validation
      const localAccountsRaw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      const localWrappedRaw = localStorage.getItem(STORAGE_WRAPPED_KEY);
      let loadedAccounts: AIAccount[] = [];
      if (localAccountsRaw) {
        const parsedAcc = JSON.parse(localAccountsRaw);
        if (Array.isArray(parsedAcc)) {
          loadedAccounts = parsedAcc
            .filter(
              (a): a is AIAccount =>
                Boolean(a && typeof a.id === "string" && typeof a.account_label === "string")
            )
            .map((a) =>
              isPaidOnlyProvider(a.provider) && a.tier === "free"
                ? { ...a, tier: "paid" as TierType }
                : a
            );
        }
      }
      setAccounts(loadedAccounts);
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(loadedAccounts));
      if (loadedAccounts.length === 0) {
        localStorage.removeItem(STORAGE_WRAPPED_KEY);
        setWrappedReport(null);
      } else if (localWrappedRaw) {
        const parsedReport = JSON.parse(localWrappedRaw) as WrappedReportPayload;
        if (parsedReport && typeof parsedReport.headline === "string") {
          const refreshed = buildLocalWrappedReport(
            loadedAccounts,
            parsedReport.mode ?? "everyday",
            parsedReport
          );
          setWrappedReport(refreshed);
          localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(refreshed));
        } else {
          localStorage.removeItem(STORAGE_WRAPPED_KEY);
          setWrappedReport(null);
        }
      }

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
    if (next.length === 0) {
      setWrappedReport(null);
      localStorage.removeItem(STORAGE_WRAPPED_KEY);
    } else if (wrappedReport) {
      const updated = buildLocalWrappedReport(next, mode);
      setWrappedReport(updated);
      localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(updated));
    }
  }

  async function handleCreateAccount(input: {
    provider: ProviderId;
    surface: "chat" | "coding_agent";
    tier: TierType;
    paid_months?: number;
    verified_source?: "export" | "tap" | "extension" | "manual";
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

  const handleMergeSyncedAccounts = useCallback(
    (syncedAccounts: AIAccount[], insights?: Partial<WrappedReportPayload>) => {
      const mergedMap = new Map<string, AIAccount>();
      for (const existing of accounts) {
        const key = `${existing.provider}::${existing.email_address || existing.account_label}`;
        mergedMap.set(key, existing);
      }
      for (const incoming of syncedAccounts) {
        const key = `${incoming.provider}::${incoming.email_address || incoming.account_label}`;
        mergedMap.set(key, incoming);
      }
      const nextAccounts = Array.from(mergedMap.values());
      const nextInsights = insights ? { ...(realInsights ?? {}), ...insights } : realInsights;
      if (insights) {
        setRealInsights(nextInsights);
      }

      setAccounts(nextAccounts);
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(nextAccounts));

      if (nextAccounts.length > 0) {
        const report = buildLocalWrappedReport(nextAccounts, mode, nextInsights);
        setWrappedReport(report);
        localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(report));
        setActiveTab("wrapped");
      }
    },
    [accounts, mode, realInsights]
  );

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

  async function handleGenerateWrapped() {
    if (accounts.length === 0) {
      setWrappedReport(null);
      localStorage.removeItem(STORAGE_WRAPPED_KEY);
      setErrorMsg("Add at least one email and AI service first to generate your AIwrapped.");
      setActiveTab("accounts");
      return;
    }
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
        report = buildLocalWrappedReport(accounts, mode, realInsights);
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
      <main className="min-h-[100dvh] bg-[#0A0A0D] p-6 sm:p-10">
        <div className="mx-auto max-w-[1320px] space-y-6 animate-pulse">
          <div className="h-12 w-full rounded-xl bg-white/[0.06]" />
          <div className="h-64 w-full rounded-2xl bg-white/[0.06]" />
        </div>
      </main>
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof Sparkles }> = [
    { id: "accounts", label: `1. Pick Your AIs (${accounts.length})`, icon: Bot },
    { id: "wrapped", label: "2. My AIwrapped", icon: Sparkles },
  ];

  const ambientProvider = wrappedReport?.top_provider || accounts[0]?.provider || "default";

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#0A0A0D] text-white">
      {/* Persistent Ambient WebGL Chroma Shader Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider={ambientProvider} className="opacity-60" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(10,10,13,0.68)_0%,rgba(10,10,13,0.90)_65%,rgba(10,10,13,0.97)_100%)]"
        />
      </div>

      <header className="border-b border-white/[0.10] bg-[#0A0A0D]/70 backdrop-blur-xl sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white">
              AIwrapped
            </span>
            <span className="font-mono text-[11px] text-white/55">/ No login needed</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative inline-flex rounded-full border border-white/[0.14] bg-white/[0.06] p-1 backdrop-blur-md">
              {(["everyday", "technical"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active ? "text-[#0A0A0D]" : "text-white/70 hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="workspace-mode-pill"
                        transition={springFluid}
                        className="absolute inset-0 -z-10 rounded-full bg-white"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E25436] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(226,84,54,0.35)] hover:bg-[#cf482c] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate AIwrapped
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 py-8 sm:px-8 space-y-8">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/15 backdrop-blur-md px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="relative inline-flex flex-wrap gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] p-1 backdrop-blur-md">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active ? "text-white" : "text-white/65 hover:text-white"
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
            onMergeSyncedAccounts={handleMergeSyncedAccounts}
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
      </div>
    </main>
  );
}
