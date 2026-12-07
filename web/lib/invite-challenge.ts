import type { WrappedReportPayload } from "./types";
import { cleanTag } from "./wrapped-classifier";

export interface FriendChallengePayload {
  archetype: string;
  duo: string;
  topAi: string;
  topAiPct: number;
  thinkingAge: number;
  peakMonth: string;
  messages: number;
  rank: string;
  topTopics: string[];
}

export function buildFriendChallengeData(
  report: WrappedReportPayload
): FriendChallengePayload {
  const topAiItem = report.provider_breakdown[0];
  return {
    archetype: cleanTag(report.archetype, 4, 28, "All-Rounder"),
    duo: cleanTag(report.relationship_status?.title, 4, 28, "Day-One Bestie"),
    topAi: cleanTag(topAiItem?.display_name || report.top_provider, 3, 24, "ChatGPT"),
    topAiPct: Math.round(topAiItem?.share_pct ?? 100),
    thinkingAge: report.thinking_age?.age ?? 25,
    peakMonth: cleanTag(report.peak_month, 2, 16, "Full Year"),
    messages: Math.max(0, Math.round(report.total_prompts || 0)),
    rank: cleanTag(report.global_rank?.percentile, 3, 20, "Top 5%"),
    topTopics: (report.life_categories ?? [])
      .slice(0, 3)
      .map((c) => cleanTag(c.name, 4, 24))
      .filter(Boolean),
  };
}

export function buildFriendChallengeUrl(report: WrappedReportPayload): string {
  const compact = buildFriendChallengeData(report);
  const raw = JSON.stringify({
    a: compact.archetype,
    d: compact.duo,
    ai: compact.topAi,
    ap: compact.topAiPct,
    age: compact.thinkingAge,
    pm: compact.peakMonth,
    m: compact.messages,
    rk: compact.rank,
    t: compact.topTopics,
  });

  try {
    const bytes = new TextEncoder().encode(raw);
    let bin = "";
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    return `https://aiwrapped2026.vercel.app/dashboard?friend=${b64}`;
  } catch {
    return "https://aiwrapped2026.vercel.app/dashboard";
  }
}

export function decodeFriendChallengeParam(
  encoded: string | null | undefined
): FriendChallengePayload | null {
  if (!encoded || encoded.length > 1500) return null;
  try {
    const norm = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = norm + "=".repeat((4 - (norm.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;

    const topTopics = Array.isArray(parsed.t)
      ? parsed.t.map((x) => cleanTag(x, 4, 24)).filter(Boolean).slice(0, 3)
      : [];

    const archetype = cleanTag(parsed.a, 4, 28);
    if (!archetype) return null;

    return {
      archetype,
      duo: cleanTag(parsed.d, 4, 28, "AI Bestie"),
      topAi: cleanTag(parsed.ai, 3, 24, "AI Companion"),
      topAiPct: Math.min(100, Math.max(1, Math.round(Number(parsed.ap) || 100))),
      thinkingAge: Math.min(80, Math.max(15, Math.round(Number(parsed.age) || 25))),
      peakMonth: cleanTag(parsed.pm, 2, 16, "Full Year"),
      messages: Math.max(0, Math.round(Number(parsed.m) || 0)),
      rank: cleanTag(parsed.rk, 3, 20, "Top 5%"),
      topTopics,
    };
  } catch {
    return null;
  }
}

export function scoreFriendChemistry(
  friend: FriendChallengePayload,
  mine: WrappedReportPayload | null
): number | null {
  if (!mine) return null;
  const myCats = (mine.life_categories ?? []).map((c) => c.name.toLowerCase());
  const friendWords = friend.topTopics.join(" ").toLowerCase();
  let overlap = 0;
  for (const cat of myCats) {
    const firstWord = cat.split(/\s+/)[0];
    if (firstWord && friendWords.includes(firstWord)) overlap += 1;
  }
  const sameArchetype = mine.archetype.toLowerCase() === friend.archetype.toLowerCase() ? 10 : 0;
  const sameAi =
    mine.top_provider.toLowerCase() === friend.topAi.toLowerCase() ? 8 : 0;
  const ageDiff = Math.abs((mine.thinking_age?.age ?? 25) - friend.thinkingAge);
  const ageScore = ageDiff <= 3 ? 8 : ageDiff <= 7 ? 4 : 0;
  return Math.min(98, 62 + overlap * 9 + sameArchetype + sameAi + ageScore);
}
