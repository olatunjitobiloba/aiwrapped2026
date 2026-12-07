"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  AlertCircle,
  MessageSquarePlus,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { springFluid } from "@/lib/motion";
import {
  decodeFriendChallengeParam,
  scoreFriendChemistry,
  type FriendChallengePayload,
} from "@/lib/invite-challenge";
import {
  PROVIDERS,
  isPaidOnlyProvider,
  type AIAccount,
  type ExperienceMode,
  type LifeCategoryShowcase,
  type SeasonalEra,
  type TierType,
  type WrappedReportPayload,
  type WrappedSlide,
} from "@/lib/types";
import {
  classifyPersona,
  classifyPromptStyle,
  classifyRelationshipStatus,
  classifyThinkingAge,
  cleanTag,
  computeGlobalRank,
  mergeLifeCategories,
  normalizeLifeCategories,
} from "@/lib/wrapped-classifier";
import { WrappedDeck } from "./wrapped-deck";
import { AccountsPanel } from "./accounts-panel";
import { ChromaShaderCanvas } from "./chroma-shader-canvas";
import { BrandLogo } from "./brand-logo";

type TabId = "accounts" | "wrapped";

const STORAGE_ACCOUNTS_KEY = "aiwrapped_local_accounts_v1";
const STORAGE_WRAPPED_KEY = "aiwrapped_local_report_v2";

function buildLocalWrappedReport(
  accounts: AIAccount[],
  mode: ExperienceMode,
  realInsights?: Partial<WrappedReportPayload> | null
): WrappedReportPayload {
  const totalSessions = accounts.reduce((sum, a) => sum + a.sessions_count, 0);
  const totalPrompts = accounts.reduce((sum, a) => sum + a.prompts_count, 0);
  const totalTokens = accounts.reduce((sum, a) => sum + a.tokens_estimated, 0);
  const hoursSaved = Number((totalPrompts * 0.08).toFixed(1));

  const getAccountWeight = (a: AIAccount) =>
    a.prompts_count > 0
      ? a.prompts_count
      : a.sessions_count > 0
      ? a.sessions_count * 14
      : a.tokens_estimated > 0
      ? Math.max(10, Math.round(a.tokens_estimated / 400))
      : a.monthly_activity?.some((v) => v > 0)
      ? a.monthly_activity.reduce((s, v) => s + v, 0) * 14
      : 120;

  const sorted = [...accounts].sort((a, b) => getAccountWeight(b) - getAccountWeight(a));
  const top = sorted[0];
  const topProvider =
    PROVIDERS.find((p) => p.id === top?.provider)?.name ?? top?.account_label ?? "None yet";
  const topTier = top?.tier ?? "free";

  const denom = Math.max(
    1,
    sorted.reduce((sum, a) => sum + getAccountWeight(a), 0)
  );
  const providerBreakdown = sorted.map((a) => ({
    provider: a.provider,
    display_name: PROVIDERS.find((p) => p.id === a.provider)?.name ?? a.account_label ?? a.provider,
    surface: a.surface,
    tier: a.tier,
    account_label: a.account_label,
    prompts_count: a.prompts_count,
    sessions_count: a.sessions_count,
    share_pct: Number(((getAccountWeight(a) / denom) * 100).toFixed(1)),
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
  const topProviderShare = providerBreakdown[0]?.share_pct ?? 100;

  // Normalize / sanitize life categories from realInsights or fall back cleanly from topPurposes
  const fallbackRawPurposes =
    realInsights?.top_purposes?.length
      ? realInsights.top_purposes.map((p) => ({
          name: cleanTag(p.label, 4, 24) || "Everyday Decisions",
          weight: p.pct,
          highlights: [`${cleanTag(p.label, 3, 24)} sessions`],
        }))
      : [
          {
            name: codingAgents.length > 0 ? "Technology & Coding" : "Learning & Study",
            weight: 45,
            highlights: ["Deep technical Q&A", "Step-by-step explanations", "Daily problem solving"],
          },
          {
            name: "Career & Business",
            weight: 30,
            highlights: ["Strategy & planning", "Writing crisp pitches", "Workflow organization"],
          },
          {
            name: "Everyday Decisions",
            weight: 25,
            highlights: ["Quick comparisons", "Decision checklists", "Daily brainstorming"],
          },
        ];

  const lifeCategories: LifeCategoryShowcase[] =
    realInsights?.life_categories && realInsights.life_categories.length > 0
      ? normalizeLifeCategories(
          realInsights.life_categories.map((c) => ({
            id: c.id,
            name: c.name,
            weight: c.share_pct,
            chats_estimate: c.chats_estimate,
            accent: c.accent,
            highlights: c.highlights,
          }))
        )
      : normalizeLifeCategories(fallbackRawPurposes);

  const topPurposes = lifeCategories.slice(0, 5).map((c) => ({
    label: c.name,
    pct: c.share_pct,
  }));

  const rawGolden = cleanTag(realInsights?.golden_hour, 6, 26).replace(
    /\s+\b(to|at|from|and|-)\s*$/i,
    ""
  );
  const peakWindow = rawGolden;
  const isLateNight =
    Boolean(peakWindow) &&
    /\b(10|11)\s*(:\d+)?\s*pm\b|\b(12|1|2|3|4)\s*(:\d+)?\s*am\b/i.test(peakWindow);

  const longestStreakDays =
    realInsights?.longest_streak_days ||
    Math.min(45, Math.max(7, Math.round(totalSessions / 2) + 5));
  const favoriteDay = cleanTag(realInsights?.favorite_day, 2, 16);
  const biggestDay = cleanTag(realInsights?.biggest_day, 3, 20);
  const overusedPhrase = cleanTag(realInsights?.overused_phrase, 4, 28) || "Make it simpler";
  const repeatedCorrection =
    cleanTag(realInsights?.repeated_correction, 5, 34) || "Keep it shorter";

  const deterministicPersona = classifyPersona({
    categories: lifeCategories,
    isLateNight,
  });
  const archetype = deterministicPersona.title;
  const clubName = deterministicPersona.clubName;
  const bookTitle = deterministicPersona.bookTitle;

  const relationshipStatus = classifyRelationshipStatus({
    accountCount: accounts.length,
    topProviderShare,
    categoryCount: lifeCategories.length,
    isLateNight,
  });

  const thinkingAge =
    realInsights?.thinking_age ??
    classifyThinkingAge({
      categoryCount: lifeCategories.length,
      topCategoryId: lifeCategories[0]?.id,
      isLateNight,
    });

  const correctionCount =
    realInsights?.correction_count ?? Math.max(8, Math.round(totalPrompts * 0.09));
  const promptStyle =
    realInsights?.prompt_style ?? classifyPromptStyle(undefined, correctionCount);

  const discography =
    realInsights?.discography?.length
      ? realInsights.discography.map((d) => cleanTag(d, 4, 28)).filter(Boolean)
      : lifeCategories.slice(0, 4).map((c) => c.highlights[0] || c.name);

  const abandonedProject =
    cleanTag(realInsights?.abandoned_project, 4, 30) ||
    lifeCategories[1]?.highlights[0] ||
    "Weekend Automation App";

  const latestBedtime = cleanTag(realInsights?.latest_bedtime, 3, 18);
  const topPhrases =
    realInsights?.top_phrases?.length
      ? realInsights.top_phrases.map((p) => cleanTag(p, 4, 28)).filter(Boolean)
      : [overusedPhrase, "step by step", "make it cleaner"];

  const FULL_QUARTER_MONTHS: Record<"Q1" | "Q2" | "Q3" | "Q4", string> = {
    Q1: "January to March",
    Q2: "April to June",
    Q3: "July to September",
    Q4: "October to December",
  };
  const QUARTER_MONTH_NAMES: Record<"Q1" | "Q2" | "Q3" | "Q4", [string, string, string]> = {
    Q1: ["Jan", "Feb", "Mar"],
    Q2: ["Apr", "May", "Jun"],
    Q3: ["Jul", "Aug", "Sep"],
    Q4: ["Oct", "Nov", "Dec"],
  };

  const seasonalEras: SeasonalEra[] =
    realInsights?.seasonal_eras && realInsights.seasonal_eras.length === 4
      ? realInsights.seasonal_eras.map((era) => {
          const slots = QUARTER_MONTH_NAMES[era.quarter] ?? ["Jan", "Feb", "Mar"];
          const MISSING_MONTH_RE =
            /outside memory|context window|memory window|out of context|no chats|light chats|quiet month|cannot see|not visible|no record/i;
          const rawBreakdown =
            era.month_breakdown && era.month_breakdown.length > 0
              ? era.month_breakdown
              : [
                  { month: slots[0], topic: era.headline_category || "Early focus" },
                  { month: slots[1], topic: era.highlight || "Mid-season chats" },
                  { month: slots[2], topic: "Follow-ups & deep dives" },
                ];
          const breakdown = rawBreakdown.filter(
            (item) => item.topic.trim() && !MISSING_MONTH_RE.test(item.topic.trim())
          );
          return {
            ...era,
            months: FULL_QUARTER_MONTHS[era.quarter] ?? era.months,
            month_breakdown: breakdown,
          };
        })
      : [
          {
            quarter: "Q1",
            months: "January to March",
            headline_category: lifeCategories[0]?.name || "Learning & Study",
            highlight: lifeCategories[0]?.highlights[0] || "First big questions",
            month_breakdown: [
              { month: "Jan", topic: lifeCategories[0]?.highlights[0] || "Early 2026 kickoff" },
              { month: "Feb", topic: lifeCategories[0]?.highlights[1] || "Course & concept deep dives" },
              { month: "Mar", topic: lifeCategories[1]?.highlights[0] || "Spring planning & ideas" },
            ],
          },
          {
            quarter: "Q2",
            months: "April to June",
            headline_category: lifeCategories[1]?.name || lifeCategories[0]?.name || "Projects",
            highlight: lifeCategories[1]?.highlights[0] || "Building daily momentum",
            month_breakdown: [
              { month: "Apr", topic: lifeCategories[1]?.highlights[0] || "Daily workflows" },
              { month: "May", topic: lifeCategories[1]?.highlights[1] || "Mid-year projects" },
              { month: "Jun", topic: lifeCategories[2]?.highlights[0] || "New focus areas" },
            ],
          },
          {
            quarter: "Q3",
            months: "July to September",
            headline_category: lifeCategories[2]?.name || lifeCategories[0]?.name || "Lifestyle",
            highlight: lifeCategories[2]?.highlights[0] || "Exploring new worlds",
            month_breakdown: [
              { month: "Jul", topic: lifeCategories[2]?.highlights[0] || "Summer deep dives" },
              { month: "Aug", topic: lifeCategories[2]?.highlights[1] || "Research & creative sparks" },
              { month: "Sep", topic: lifeCategories[0]?.highlights[2] || "Back-in-motion builds" },
            ],
          },
          {
            quarter: "Q4",
            months: "October to December",
            headline_category: lifeCategories[0]?.name || "Full Momentum",
            highlight: lifeCategories[0]?.highlights[1] || "Year-end deep dives",
            month_breakdown: [
              { month: "Oct", topic: lifeCategories[0]?.highlights[1] || "Peak project sprint" },
              { month: "Nov", topic: lifeCategories[0]?.highlights[2] || "Shipping & polishing" },
              { month: "Dec", topic: "Year-end wrap-up" },
            ],
          },
        ];

  const timeMachine =
    cleanTag(realInsights?.time_machine, 14, 96) ||
    `Early 2026: ${seasonalEras[0].headline_category} -> Late 2026: ${seasonalEras[3].headline_category}.`;

  const throwbackMemories =
    realInsights?.throwback_memories?.length
      ? realInsights.throwback_memories
      : [
          `Early 2026: Started with ${seasonalEras[0]?.highlight || lifeCategories[0]?.highlights[0] || "early questions"}.`,
          `Mid-year shift: Explored ${lifeCategories[2]?.highlights[0] || seasonalEras[1]?.highlight || "new domains"}.`,
          `Status check on ${abandonedProject}: still thinking about ${lifeCategories[1]?.highlights[0] || "shipping this"}?`,
        ];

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
  const peakMonth =
    cleanTag(realInsights?.peak_month, 2, 16) ||
    (hasAnyMonthly ? MONTH_NAMES[peakMonthIdx] : "Full Year");

  const earliestDates = accounts
    .map((a) => a.first_seen_date)
    .filter((d): d is string => Boolean(d))
    .sort();
  const rawFirstSeen =
    cleanTag(realInsights?.first_seen_label, 5, 34) || earliestDates[0] || "January 2026";
  const firstSeenLabel = rawFirstSeen === "Jan 2026" ? "January 2026" : rawFirstSeen;

  const spendSummaryLine =
    totalSpendUsd > 0
      ? `$${totalSpendUsd} across ${totalPaidMonths} paid mo and ${totalFreeMonths} free mo.`
      : `${accounts.length} AI${accounts.length === 1 ? "" : "s"} combined · Private in your browser`;

  const displayTally =
    totalPrompts > 0
      ? totalPrompts
      : Math.max(1200, lifeCategories.reduce((s, c) => s + c.chats_estimate * 11, 0));
  const displayHours = totalPrompts > 0 ? hoursSaved : Number((displayTally * 0.08).toFixed(1));
  const tallyUnit = totalPrompts > 0 ? "questions & messages" : "messages sent";

  const globalRank =
    realInsights?.global_rank ??
    computeGlobalRank({
      totalPrompts: displayTally,
      categoryCount: lifeCategories.length,
      longestStreakDays,
      topCategoryName: lifeCategories[0]?.name || "AI workflows",
    });

  const hasVerifiedTiming = Boolean(peakWindow && latestBedtime);
  const sanctuary = realInsights?.sanctuary ?? {
    place: isLateNight
      ? "Midnight Desk Lamp"
      : codingAgents.length > 0
      ? "Quiet Terminal Glow"
      : "Sunday Morning Coffee",
    time: peakWindow || "Verified in export logs",
    vibe: favoriteDay
      ? `${favoriteDay}s · ${longestStreakDays}-day peak streak`
      : `${longestStreakDays}-day active streak`,
  };

  const twin = realInsights?.twin ?? (() => {
    const topId = lifeCategories[0]?.id || "";
    const geo =
      topId.includes("code") || topId.includes("tech") || topId.includes("career")
        ? { city: "Zurich", country: "Switzerland" }
        : topId.includes("creative") || topId.includes("writing") || topId.includes("design")
        ? { city: "Kyoto", country: "Japan" }
        : topId.includes("finance") || topId.includes("business")
        ? { city: "Singapore", country: "Singapore" }
        : { city: "Stockholm", country: "Sweden" };
    return {
      city: geo.city,
      country: geo.country,
      trait: `${archetype} jumping from ${lifeCategories[0]?.name || "Learning"} to ${lifeCategories[1]?.name || "Projects"}`,
      shared: [
        lifeCategories[0]?.name || "Learning",
        lifeCategories[1]?.name || "Technology",
        topProvider,
      ],
    };
  })();

  // Start immediately from January / early 2026, then full-year tally, global rank, and interactive worlds
  const slides: WrappedSlide[] = [
    {
      id: "intro_2026",
      kind: "title_2026",
      title: "01 · 2026 AI-Wrapped",
      setupLine: "You & your AI, all year long",
      stat: "2026",
      subtitle: `${lifeCategories.length} topics · ${accounts.length} AI${accounts.length === 1 ? "" : "s"}`,
      detail: `Main vibe: ${archetype}`,
      accent: "indigo",
    },
    {
      id: "first_chat_zoom",
      kind: "first_chat_zoom",
      title: "02 · Day One",
      setupLine: "Remember where it all began?",
      stat: seasonalEras[0].highlight,
      subtitle: firstSeenLabel,
      detail: peakMonth,
      accent: "violet",
    },
    {
      id: "counter",
      kind: "escalating_counter",
      counterTarget: displayTally,
      counterUnit: tallyUnit,
      title: "03 · Total Chats",
      setupLine: "You really told me everything",
      stat: String(displayTally),
      subtitle: `About ${displayHours} hours chatting together`,
      detail: peakMonth && peakMonth !== "Full Year" ? `Busiest month: ${peakMonth}` : "All 2026 long",
      accent: "indigo",
    },
    {
      id: "global_rank",
      kind: "global_rank",
      title: "04 · Your Rank",
      setupLine: "How active you were",
      stat: globalRank.percentile,
      statusBadge: "HOW ACTIVE YOU WERE",
      subtitle: `${globalRank.score}/100 Activity Score`,
      detail: globalRank.top_category_rank,
      accent: "emerald",
    },
    {
      id: "globe_pulse",
      kind: "globe_pulse",
      title: "05 · Everyone on AI",
      setupLine: "The whole world asked AI this year",
      stat: "2026",
      subtitle: "Here was your share of those chats",
      detail: `${displayTally.toLocaleString()} messages by you`,
      accent: "indigo",
    },
    {
      id: "category_count",
      kind: "category_count",
      title: "06 · All Your Topics",
      setupLine: "Everything you brought up in 2026",
      stat: String(lifeCategories.length),
      subtitle: "different areas of your life",
      pills: lifeCategories.slice(0, 8).map((c) => c.name),
      detail: "From big projects to quick everyday questions",
      accent: "emerald",
    },
  ];

  // Clear best-friend AI duo dynamic
  slides.push({
    id: "relationship_status",
    kind: "relationship_status",
    title: `${String(slides.length + 1).padStart(2, "0")} · Duo Vibe`,
    setupLine: "What kind of besties were we?",
    stat: relationshipStatus.title,
    statusBadge: relationshipStatus.badge,
    subtitle: relationshipStatus.caption,
    detail: `Top AI: ${topProvider}`,
    accent: "violet",
  });

  // Standalone Spotify-style AI Thinking Age slide (clean big number, no repeated Top 5 list)
  slides.push({
    id: "thinking_age",
    kind: "thinking_age",
    title: `${String(slides.length + 1).padStart(2, "0")} · Thinking Age`,
    setupLine: "How old your chat style feels",
    stat: String(thinkingAge.age),
    subtitle: thinkingAge.caption,
    detail: `${lifeCategories.length} topics across 2026`,
    accent: "indigo",
  });

  // 4-Season Evolution (Early to Late 2026)
  slides.push({
    id: "seasonal_eras",
    kind: "seasonal_eras",
    title: `${String(slides.length + 1).padStart(2, "0")} · Four Seasons`,
    setupLine: "How your focus changed across the year",
    stat: "Full Year 2026",
    subtitle: "Your year in 4 seasons",
    eras: seasonalEras,
    accent: "indigo",
  });

  // Optional Lock-In Window ONLY when timestamps were verified from real logs/exports
  if (hasVerifiedTiming) {
    slides.push({
      id: "thinking_place",
      kind: "thinking_place",
      title: `${String(slides.length + 1).padStart(2, "0")} · Peak Window`,
      setupLine: favoriteDay ? `Most active on ${favoriteDay}s` : "Verified from your chat times",
      stat: sanctuary.place,
      subtitle: sanctuary.vibe,
      detail: sanctuary.time,
      accent: "violet",
    });
  }

  // Nostalgic & Playful "Remember When..." Slide grounded strictly in real topics
  slides.push({
    id: "throwbacks",
    kind: "throwbacks",
    title: `${String(slides.length + 1).padStart(2, "0")} · 2026 Rewind`,
    setupLine: "Moments straight from your chat history",
    stat: "Remember when...",
    subtitle: "Things you almost forgot asking",
    pills: throwbackMemories.slice(0, 3),
    detail: `Still thinking about: ${abandonedProject}`,
    accent: "indigo",
  });

  // Catchphrase & Playful Inside Joke Slide
  slides.push({
    id: "prompt_style",
    kind: "standard",
    title: `${String(slides.length + 1).padStart(2, "0")} · Your Line`,
    setupLine: "You said this phrase nonstop...",
    stat: `"${topPhrases[0]}"`,
    subtitle: promptStyle.caption,
    detail: `Unfinished idea check: ${abandonedProject}`,
    accent: "emerald",
  });

  // Single Dedicated Top 5 Trading Card Pack (kept ONCE so Top 5 never repeats in 3 places)
  slides.push({
    id: "trading_cards",
    kind: "trading_cards",
    title: `${String(slides.length + 1).padStart(2, "0")} · Your Top 5`,
    setupLine: "Tap card to flip",
    stat: "Your Top 5",
    subtitle: "Swipe or tap arrows to browse",
    detail: "2026 Trading Card Pack",
    accent: "indigo",
  });

  // In-Card 2026 AI Timeline & Ranked AI Percentages
  slides.push({
    id: "ai_timeline",
    kind: "ai_timeline",
    title: `${String(slides.length + 1).padStart(2, "0")} · Timeline & AIs`,
    setupLine: "How 2026 moved month by month",
    stat: peakMonth || "Full Year",
    subtitle: firstSeenLabel,
    detail: `${displayTally.toLocaleString()} total messages`,
    accent: "indigo",
  });

  // In-Card Full Topics & Highlights Explorer
  slides.push({
    id: "all_categories",
    kind: "all_categories",
    title: `${String(slides.length + 1).padStart(2, "0")} · All Topics`,
    setupLine: `Every highlight across all ${lifeCategories.length} topics`,
    stat: "All Topics",
    subtitle: "Tap any topic to inspect details",
    items: lifeCategories.slice(0, 5).map((c) => ({
      label: c.name,
      meta: `${c.highlights.length} highlights`,
      pct: c.share_pct,
      accent: c.accent,
    })),
    accent: "emerald",
  });

  // In-Card Thermal AI Receipt
  slides.push({
    id: "ai_receipt",
    kind: "ai_receipt",
    title: `${String(slides.length + 1).padStart(2, "0")} · AI Receipt`,
    setupLine: "Order #2026",
    stat: "Your Receipt",
    subtitle: `${displayTally.toLocaleString()} messages · ${globalRank.percentile}`,
    items: lifeCategories.slice(0, 5).map((c) => ({
      label: c.name,
      pct: c.share_pct,
      accent: c.accent,
    })),
    accent: "amber",
  });

  // Clean Snapshot Summary Poster (NO repeated Top 5 list)
  slides.push({
    id: "summary_poster",
    kind: "summary_poster",
    title: `${String(slides.length + 1).padStart(2, "0")} · 2026 Snapshot`,
    setupLine: bookTitle,
    stat: archetype,
    subtitle: relationshipStatus.title,
    detail: "aiwrapped2026.vercel.app",
    accent: "amber",
  });

  // Friend Challenge Invite Card + Shareable Link
  slides.push({
    id: "wrapped_party",
    kind: "wrapped_party",
    title: `${String(slides.length + 1).padStart(2, "0")} · Invite Friends`,
    setupLine: "Challenge a friend to compare",
    stat: "Compare with friends",
    subtitle: "Share your challenge image & link",
    detail: `${accounts.length} AI${accounts.length === 1 ? "" : "s"} · ${lifeCategories.length} topics`,
    accent: "violet",
  });

  return {
    period_label: "2026 AIwrapped",
    mode,
    archetype,
    archetype_tagline: deterministicPersona.tagline,
    headline: `2026 AIwrapped: ${archetype}`,
    top_provider: topProvider,
    top_tier: topTier,
    total_sessions: totalSessions,
    total_prompts: displayTally,
    total_tokens: totalTokens,
    hours_saved: displayHours,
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
    life_categories: lifeCategories,
    seasonal_eras: seasonalEras,
    relationship_status: relationshipStatus,
    thinking_age: thinkingAge,
    prompt_style: promptStyle,
    throwback_memories: throwbackMemories,
    twin,
    sanctuary,
    global_rank: globalRank,
    total_spend_usd: totalSpendUsd,
    verified_accounts_count: verifiedAccountsCount,
    monthly_activity: finalMonthly,
    first_seen_label: firstSeenLabel,
    peak_month: peakMonth,
    tier_note: spendSummaryLine,
    provider_breakdown: providerBreakdown,
    coding_agents: codingAgents,
    slides,
    share_card_text: `My 2026 AI-Wrapped\nGlobal Rank: ${globalRank.percentile} (${globalRank.score}/100)\nStatus: ${relationshipStatus.title}\nPersona: ${archetype}\nCategories: ${lifeCategories.slice(0, 5).map((c) => c.name).join(", ")}\nPeak Month: ${peakMonth}`,
  };
}

export function SyncWrapWorkspace() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [generatingWrapped, setGeneratingWrapped] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const mode: ExperienceMode = "everyday";
  const [activeTab, setActiveTab] = useState<TabId>("accounts");

  const [accounts, setAccounts] = useState<AIAccount[]>([]);
  const [realInsights, setRealInsights] = useState<Partial<WrappedReportPayload> | null>(null);
  const [wrappedReport, setWrappedReport] = useState<WrappedReportPayload | null>(null);
  const [revealStage, setRevealStage] = useState<0 | 1 | 2 | 3>(0);
  const [friendChallenge, setFriendChallenge] = useState<FriendChallengePayload | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  const triggerEmotionalIntro = useCallback(() => {
    setRevealStage(1);
    setTimeout(() => setRevealStage((s) => (s === 1 ? 2 : s)), 320);
    setTimeout(() => setRevealStage((s) => (s === 2 ? 3 : s)), 640);
    setTimeout(() => setRevealStage(0), 950);
  }, []);

  const activateDemoStory = useCallback(() => {
    setErrorMsg(null);
    const demoAccounts: AIAccount[] = [
      {
        id: "demo-1",
        user_id: "demo",
        provider: "chatgpt",
        surface: "chat",
        tier: "paid",
        paid_months: 3,
        account_label: "ChatGPT",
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
        account_label: "Claude",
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
        provider: "claude_code",
        surface: "coding_agent",
        tier: "paid",
        paid_months: 4,
        account_label: "Claude Code",
        sessions_count: 34,
        prompts_count: 240,
        tokens_estimated: 100800,
        context_budget_tokens: 24000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
      {
        id: "demo-4",
        user_id: "demo",
        provider: "gemini",
        surface: "chat",
        tier: "free",
        paid_months: 0,
        account_label: "Gemini",
        sessions_count: 25,
        prompts_count: 165,
        tokens_estimated: 69300,
        context_budget_tokens: 32000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
      {
        id: "demo-5",
        user_id: "demo",
        provider: "deepseek",
        surface: "chat",
        tier: "free",
        paid_months: 0,
        account_label: "DeepSeek",
        sessions_count: 14,
        prompts_count: 92,
        tokens_estimated: 38640,
        context_budget_tokens: 32000,
        sync_enabled: true,
        last_synced_at: null,
        created_at: new Date().toISOString(),
      },
    ];
    const demoInsights: Partial<WrappedReportPayload> = {
      first_seen_label: "Next.js Auth Architecture",
      golden_hour: "11:15 PM",
      latest_bedtime: "2:41 AM",
      favorite_day: "Thursday",
      biggest_day: "October 14",
      peak_month: "October",
      correction_count: 37,
      top_phrases: ["make it simpler", "step by step", "fix this bug"],
      overused_phrase: "make it simpler",
      repeated_correction: "Keep it shorter",
      abandoned_project: "Weekend Tax Bot",
      throwback_memories: [
        "Remember refactoring Next.js Auth 3 times in one evening?",
        "Did you ever finish Weekend Tax Bot?",
        "Classic 2026 moment: asking for a summer capsule wardrobe right after Postgres RLS policies.",
      ],
      seasonal_eras: [
        { quarter: "Q1", months: "January to March", headline_category: "Career & Business", highlight: "Interview prep & pitch decks" },
        { quarter: "Q2", months: "April to June", headline_category: "Fashion & Style", highlight: "Summer capsule & sneakers" },
        { quarter: "Q3", months: "July to September", headline_category: "Finance & Money", highlight: "Index ETFs & tax rules" },
        { quarter: "Q4", months: "October to December", headline_category: "Technology & Coding", highlight: "Shipping full-stack apps" },
      ],
      life_categories: [
        {
          id: "technology",
          name: "Technology & Coding",
          share_pct: 22,
          chats_estimate: 64,
          accent: "#38BDF8",
          highlights: [
            "Next.js App Router auth",
            "Python FastAPI JWT bugs",
            "WebGL Chroma shaders",
            "Postgres RLS policies",
            "Chrome Extension manifest",
            "Mobile Safari layout fixes",
            "ZIP export stream parser",
            "Automated CI test pipelines",
          ],
        },
        {
          id: "career",
          name: "Career & Business",
          share_pct: 14,
          chats_estimate: 41,
          accent: "#818CF8",
          highlights: [
            "Startup founder pitch script",
            "Senior engineer mock interview",
            "Cold outreach email rewrites",
            "Salary negotiation prep",
            "Spring client proposal deck",
            "Freelance contract checklist",
            "Portfolio case study bullets",
            "Product launch checklist",
          ],
        },
        {
          id: "finance",
          name: "Finance & Money",
          share_pct: 12,
          chats_estimate: 32,
          accent: "#34D399",
          highlights: [
            "Monthly savings split",
            "Index fund expense ratios",
            "Freelance tax deductions",
            "Emergency fund target",
            "SaaS subscription audit",
            "Currency transfer fees",
            "Year-end budget reset",
            "Pricing tier math",
          ],
        },
        {
          id: "fashion",
          name: "Fashion & Style",
          share_pct: 10,
          chats_estimate: 28,
          accent: "#F472B6",
          highlights: [
            "Neutral capsule wardrobe",
            "Minimalist jacket fit",
            "Smart casual wedding guest",
            "Daily cleanser & SPF",
            "Color palette matching",
            "Sneaker rotation cleanup",
            "Carry-on packing list",
            "Tailoring hem lengths",
          ],
        },
        {
          id: "health",
          name: "Health & Fitness",
          share_pct: 9,
          chats_estimate: 25,
          accent: "#4ADE80",
          highlights: [
            "3-day hypertrophy split",
            "High-protein breakfast swaps",
            "Screen-off sleep routine",
            "Desk posture mobility",
            "5K pacing progression",
            "Electrolytes & hydration",
            "Travel jet lag recovery",
            "Progressive overload log",
          ],
        },
        {
          id: "science",
          name: "Science & Deep Dives",
          share_pct: 8,
          chats_estimate: 22,
          accent: "#60A5FA",
          highlights: [
            "Circadian rhythm biology",
            "How batteries degrade",
            "Neural attention mechanics",
            "Sleep cycles & memory",
            "Quantum tunneling basics",
            "Ocean thermal currents",
            "Caffeine half-life curves",
            "Optical color perception",
          ],
        },
        {
          id: "lifestyle",
          name: "Lifestyle & Travel",
          share_pct: 7,
          chats_estimate: 19,
          accent: "#2DD4BF",
          highlights: [
            "4-day Lisbon itinerary",
            "Apartment workspace setup",
            "Weekend solo reset plan",
            "Birthday gift brainstorm",
            "Compact tech travel bag",
            "Morning focus ritual",
            "Neighborhood cafe shortlist",
            "Flight layover guide",
          ],
        },
        {
          id: "creative",
          name: "Creative & Media",
          share_pct: 5,
          chats_estimate: 15,
          accent: "#C084FC",
          highlights: [
            "Short reel hook lines",
            "Spotify-style story pacing",
            "Book summary comparisons",
            "Sci-fi short story draft",
            "Documentary script beat",
            "Playlist naming ideas",
            "Newsletter opener hooks",
            "Podcast episode outline",
          ],
        },
        {
          id: "design",
          name: "Design & Aesthetics",
          share_pct: 5,
          chats_estimate: 14,
          accent: "#FB7185",
          highlights: [
            "Typography scale hierarchy",
            "After Effects glow layers",
            "Matte charcoal contrast",
            "Holographic card gradients",
            "Spring physics timing",
            "Minimalist poster layout",
            "9:16 mobile safe areas",
            "Icon stroke consistency",
          ],
        },
        {
          id: "food",
          name: "Food & Cooking",
          share_pct: 4,
          chats_estimate: 12,
          accent: "#22D3EE",
          highlights: [
            "15-minute garlic chicken",
            "Crispy oven potatoes",
            "Pour-over coffee ratio",
            "Homemade spice rubs",
            "Sunday meal prep menu",
            "Pantry ingredient rescue",
            "Quick protein smoothie",
            "Cast-iron pan care",
          ],
        },
        {
          id: "relationships",
          name: "People & Advice",
          share_pct: 2,
          chats_estimate: 8,
          accent: "#F9A8D4",
          highlights: [
            "Polite client boundary text",
            "Wedding toast jokes",
            "Difficult team feedback",
            "Friend group trip poll",
            "Thank-you note phrasing",
            "Reconnecting after months",
            "Conflict de-escalation tone",
            "Family dinner icebreakers",
          ],
        },
        {
          id: "philosophy",
          name: "Mindset & Faith",
          share_pct: 2,
          chats_estimate: 8,
          accent: "#C4B5FD",
          highlights: [
            "Sunday reflection prompts",
            "Anti-burnout weekly reset",
            "Stoic focus principles",
            "Handling creative doubt",
            "Gratitude journal frame",
            "Year-end review questions",
            "Long-term patience mindset",
            "Letting go of perfection",
          ],
        },
      ],
    };
    setAccounts(demoAccounts);
    setRealInsights(demoInsights);
    setWrappedReport(buildLocalWrappedReport(demoAccounts, "everyday", demoInsights));
    setActiveTab("wrapped");
    setLoading(false);
  }, []);

  const loadWorkspace = useCallback(async () => {
    setErrorMsg(null);
    try {
      const params =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const isDemo = params?.get("demo") === "1";
      const friendDecoded = decodeFriendChallengeParam(params?.get("friend"));
      if (friendDecoded) {
        setFriendChallenge(friendDecoded);
      }

      if (isDemo) {
        activateDemoStory();
        return;
      }

      // Load local no-login state first with safe array validation
      const localAccountsRaw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      const localWrappedRaw =
        localStorage.getItem(STORAGE_WRAPPED_KEY) ||
        localStorage.getItem("aiwrapped_local_report_v1");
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
          setRealInsights(refreshed);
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
  }, [activateDemoStory]);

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
      const updated = buildLocalWrappedReport(next, mode, realInsights);
      setWrappedReport(updated);
      localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(updated));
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

  function handleUpdateAccountCounts(
    id: string,
    promptsCount: number,
    sessionsCount: number
  ) {
    const safePrompts = Math.max(1, Math.round(promptsCount));
    const safeSessions = Math.max(1, Math.round(sessionsCount));
    const next = accounts.map((a) =>
      a.id === id
        ? {
            ...a,
            prompts_count: safePrompts,
            sessions_count: safeSessions,
            tokens_estimated: safePrompts * 420,
          }
        : a
    );
    persistLocalAccounts(next);
  }

  const handleMergeSyncedAccounts = useCallback(
    (syncedAccounts: AIAccount[], insights?: Partial<WrappedReportPayload>) => {
      setErrorMsg(null);
      const mergedMap = new Map<string, AIAccount>();
      for (const existing of accounts) {
        const key = `${existing.provider}::${existing.email_address || existing.account_label}`;
        mergedMap.set(key, existing);
      }
      for (const incoming of syncedAccounts) {
        const key = `${incoming.provider}::${incoming.email_address || incoming.account_label}`;
        const prev = mergedMap.get(key);
        if (prev && incoming.prompts_count === 0 && prev.prompts_count > 0) {
          mergedMap.set(key, {
            ...incoming,
            sessions_count: Math.max(prev.sessions_count, incoming.sessions_count),
            prompts_count: prev.prompts_count,
            tokens_estimated: Math.max(prev.tokens_estimated, incoming.tokens_estimated),
          });
        } else {
          mergedMap.set(key, incoming);
        }
      }
      const nextAccounts = Array.from(mergedMap.values());

      // Weight category merging & preserve dominant AI's core narrative instead of overwriting it
      const existingWeight = Math.max(
        1,
        accounts.reduce((s, a) => s + a.prompts_count, 0)
      );
      const incomingWeight = Math.max(
        1,
        syncedAccounts.reduce((s, a) => s + a.prompts_count, 0)
      );
      const incomingIsStronger = accounts.length === 0 || incomingWeight > existingWeight;

      const mergedCategories = mergeLifeCategories(
        realInsights?.life_categories,
        insights?.life_categories,
        existingWeight,
        incomingWeight
      );

      let mergedMonthly: number[] | undefined = realInsights?.monthly_activity;
      if (insights?.monthly_activity?.length === 12) {
        if (realInsights?.monthly_activity?.length === 12) {
          mergedMonthly = realInsights.monthly_activity.map(
            (v, i) => v + (insights.monthly_activity?.[i] ?? 0)
          );
        } else {
          mergedMonthly = insights.monthly_activity;
        }
      }

      const mergedThrowbacks = [
        ...(realInsights?.throwback_memories ?? []),
        ...(insights?.throwback_memories ?? []),
      ].slice(0, 4);

      const nextInsights: Partial<WrappedReportPayload> | null = insights
        ? incomingIsStronger
          ? {
              ...(realInsights ?? {}),
              ...insights,
              monthly_activity: mergedMonthly,
              throwback_memories:
                mergedThrowbacks.length > 0 ? mergedThrowbacks : undefined,
              life_categories:
                mergedCategories.length > 0
                  ? mergedCategories
                  : realInsights?.life_categories,
            }
          : {
              ...insights,
              ...(realInsights ?? {}),
              monthly_activity: mergedMonthly,
              throwback_memories:
                mergedThrowbacks.length > 0 ? mergedThrowbacks : undefined,
              life_categories:
                mergedCategories.length > 0
                  ? mergedCategories
                  : realInsights?.life_categories,
            }
        : realInsights;

      if (nextInsights) {
        setRealInsights(nextInsights);
      }

      setAccounts(nextAccounts);
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(nextAccounts));

      if (nextAccounts.length > 0) {
        const report = buildLocalWrappedReport(nextAccounts, mode, nextInsights);
        setWrappedReport(report);
        localStorage.setItem(STORAGE_WRAPPED_KEY, JSON.stringify(report));
        triggerEmotionalIntro();
        setActiveTab("wrapped");
      }
    },
    [accounts, mode, realInsights, triggerEmotionalIntro]
  );

  async function handleGenerateWrapped() {
    if (accounts.length === 0) {
      setWrappedReport(null);
      localStorage.removeItem(STORAGE_WRAPPED_KEY);
      setErrorMsg("Paste your AI's reply below first, or tap Preview demo.");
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
      triggerEmotionalIntro();
      setActiveTab("wrapped");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wrapped generation failed.");
    } finally {
      setGeneratingWrapped(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-[100dvh] bg-[#0D0D0F] p-6 sm:p-10">
        <div className="mx-auto max-w-[1280px] space-y-6 animate-pulse">
          <div className="h-12 w-full rounded-xl bg-white/[0.05]" />
          <div className="h-64 w-full rounded-2xl bg-white/[0.05]" />
        </div>
      </main>
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof Sparkles }> = [
    { id: "accounts", label: `1. Import from Any AI (${accounts.length})`, icon: MessageSquarePlus },
    { id: "wrapped", label: "2. My AIwrapped", icon: Sparkles },
  ];

  const ambientProvider = wrappedReport?.top_provider || accounts[0]?.provider || "default";

  const isFullscreenStory =
    activeTab === "wrapped" && Boolean(wrappedReport) && revealStage === 0;

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#0D0D0F] text-white">
      {/* Subtle Edge-Hugging Chroma Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider={ambientProvider} framing="ambient" className="opacity-65" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,13,15,0.52)_0%,rgba(13,13,15,0.92)_100%)]"
        />
      </div>

      <header
        className={`${
          isFullscreenStory ? "hidden lg:block" : ""
        } border-b border-white/[0.08] bg-[#0D0D0F]/80 backdrop-blur-xl sticky top-0 z-30`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center">
            <BrandLogo />
          </Link>

          <button
            type="button"
            onClick={handleGenerateWrapped}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 active:scale-[0.98] transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Play AI-Wrapped
          </button>
        </div>
      </header>

      <div className="relative mx-auto max-w-[1440px] px-4 py-6 sm:px-8 space-y-6">
        {friendChallenge && (
          <div className="rounded-2xl border border-indigo-400/30 bg-[linear-gradient(135deg,rgba(49,46,129,0.55),rgba(13,13,15,0.92))] p-5 backdrop-blur-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  <Users className="h-3 w-3" />
                  FRIEND&apos;S 2026 AI-WRAPPED
                </span>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  {friendChallenge.archetype} · {friendChallenge.duo}
                </h2>
                <p className="text-xs text-zinc-300">
                  Top AI: <strong className="text-white">{friendChallenge.topAi} ({friendChallenge.topAiPct}%)</strong> · Thinking Age:{" "}
                  <strong className="text-indigo-300">{friendChallenge.thinkingAge} yrs</strong> · Peak:{" "}
                  <strong className="text-emerald-300">{friendChallenge.peakMonth}</strong>
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss friend challenge"
                onClick={() => setFriendChallenge(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/40 text-zinc-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {friendChallenge.topTopics.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {friendChallenge.topTopics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-zinc-200"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {wrappedReport ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  {scoreFriendChemistry(friendChallenge, wrappedReport)}% AI Match with yours
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => setActiveTab("accounts")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {wrappedReport ? "Add another AI & re-check" : "Create your own 2026 AI-Wrapped"}
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 backdrop-blur-md px-4 py-3 text-xs text-rose-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {accounts.length === 0 && (
              <button
                type="button"
                onClick={activateDemoStory}
                className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#0D0D0F] hover:bg-zinc-200 transition-colors"
              >
                Preview demo
              </button>
            )}
          </div>
        )}

        <div
          className={`${
            isFullscreenStory ? "hidden lg:inline-flex" : "inline-flex"
          } relative flex-wrap gap-1 rounded-full border border-white/[0.10] bg-white/[0.04] p-1 backdrop-blur-md`}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setActiveTab(tab.id);
                }}
                className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active ? "text-[#0D0D0F]" : "text-zinc-400 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-tab-pill"
                    transition={springFluid}
                    className="absolute inset-0 -z-10 rounded-full bg-white"
                  />
                )}
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "accounts" && (
          <AccountsPanel
            accounts={accounts}
            onMergeSyncedAccounts={handleMergeSyncedAccounts}
            onDeleteAccount={handleDeleteAccount}
            onUpdateAccountCounts={handleUpdateAccountCounts}
            onPreviewDemo={activateDemoStory}
            busy={busy}
          />
        )}

        {activeTab === "wrapped" && revealStage > 0 && (
          <div className="mx-auto flex min-h-[68dvh] max-w-[420px] flex-col items-center justify-center rounded-[28px] border border-white/[0.12] bg-[#141418]/90 p-8 text-center backdrop-blur-xl space-y-6">
            <motion.div
              animate={{ scale: [0.95, 1.06, 0.95] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="flex h-16 w-16 items-center justify-center rounded-full border border-indigo-400/40 bg-indigo-500/20 text-indigo-200"
            >
              <Sparkles className="h-7 w-7" />
            </motion.div>
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                Building your 2026 Story
              </p>
              <h3 className="text-xl font-bold tracking-tight text-white">
                {revealStage === 1
                  ? "Reading your 2026 chapters..."
                  : revealStage === 2
                  ? "Ranking your top worlds & streak..."
                  : "Warming up your AI-Wrapped..."}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setRevealStage(0)}
              className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 font-mono text-[11px] text-zinc-300 hover:text-white"
            >
              Skip intro
            </button>
          </div>
        )}

        {activeTab === "wrapped" && revealStage === 0 && (
          <WrappedDeck
            report={wrappedReport}
            loading={generatingWrapped}
            onGenerate={handleGenerateWrapped}
            onPreviewDemo={activateDemoStory}
            onBackToImport={() => setActiveTab("accounts")}
            hasAccounts={accounts.length > 0}
          />
        )}
      </div>
    </main>
  );
}
