"use client";

import type { AIAccount, LifeCategoryShowcase, SeasonalEra, WrappedReportPayload } from "./types";
import { classifyTextCategory, cleanTag, normalizeLifeCategories } from "./wrapped-classifier";

export interface ExportParseResult {
  account: AIAccount;
  insights: Partial<WrappedReportPayload>;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "have", "what", "your",
  "you", "are", "was", "were", "can", "could", "would", "should", "into", "about",
  "just", "like", "then", "than", "them", "they", "their", "there", "here", "when",
  "where", "which", "while", "will", "not", "but", "all", "any", "some", "more",
  "how", "why", "who", "its", "it's", "i'm", "dont", "don't", "cant", "can't",
  "please", "want", "need", "also", "very", "really", "only", "been", "being",
  "does", "did", "done", "doing", "using", "used", "use", "one", "two", "get",
]);

const CORRECTION_PATTERNS = [
  /^no[,.\s]/i,
  /\bnot what i meant\b/i,
  /\btry again\b/i,
  /\bthat'?s wrong\b/i,
  /\bthat'?s not\b/i,
  /\bactually[,.\s]/i,
  /\bfix (this|that|it)\b/i,
  /\byou missed\b/i,
  /\bstill (broken|wrong|failing)\b/i,
];

function extractUserMessages(item: Record<string, unknown>): string[] {
  const texts: string[] = [];

  // Claude export format: chat_messages array with sender === "human"
  if (Array.isArray(item.chat_messages)) {
    for (const msg of item.chat_messages) {
      if (!msg || typeof msg !== "object") continue;
      const m = msg as Record<string, unknown>;
      if (m.sender === "human" || m.role === "user") {
        if (typeof m.text === "string" && m.text.trim()) {
          texts.push(m.text.trim());
        } else if (Array.isArray(m.content)) {
          const joined = m.content
            .map((c) => (c && typeof c === "object" && typeof (c as Record<string, unknown>).text === "string"
              ? String((c as Record<string, unknown>).text)
              : ""))
            .join(" ")
            .trim();
          if (joined) texts.push(joined);
        }
      }
    }
    return texts;
  }

  // ChatGPT export format: mapping object of nodes with message.author.role === "user"
  if (item.mapping && typeof item.mapping === "object") {
    for (const node of Object.values(item.mapping as Record<string, unknown>)) {
      if (!node || typeof node !== "object") continue;
      const msg = (node as Record<string, unknown>).message;
      if (!msg || typeof msg !== "object") continue;
      const m = msg as Record<string, unknown>;
      const author = m.author as Record<string, unknown> | undefined;
      if (author?.role !== "user") continue;
      const content = m.content as Record<string, unknown> | undefined;
      if (Array.isArray(content?.parts)) {
        const joined = content.parts
          .filter((p): p is string => typeof p === "string")
          .join(" ")
          .trim();
        if (joined) texts.push(joined);
      }
    }
  }

  return texts;
}

function collectPhraseCounts(text: string, phraseCounts: Map<string, number>) {
  // Keep readable lowercase words, ignore code blocks and URLs
  const cleaned = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ");
  const words = cleaned.split(/\s+/).filter((w) => w.length >= 2 && w.length <= 20);
  if (words.length < 2) return;

  const limit = Math.min(words.length, 60);
  for (let i = 0; i < limit - 1; i++) {
    const w1 = words[i];
    const w2 = words[i + 1];
    if (STOP_WORDS.has(w1) && STOP_WORDS.has(w2)) continue;
    const bigram = `${w1} ${w2}`;
    phraseCounts.set(bigram, (phraseCounts.get(bigram) ?? 0) + 1);

    if (i < limit - 2) {
      const w3 = words[i + 2];
      if (!STOP_WORDS.has(w1) || !STOP_WORDS.has(w3)) {
        const trigram = `${w1} ${w2} ${w3}`;
        phraseCounts.set(trigram, (phraseCounts.get(trigram) ?? 0) + 1);
      }
    }
  }
}

function isUntitled(title: string): boolean {
  const lower = title.trim().toLowerCase();
  return !lower || lower === "untitled chat" || lower === "new chat" || lower === "untitled";
}

async function extractConversationsJsonFromZip(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Locate End of Central Directory (0x06054b50) scanning backwards from end
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65558);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("This ZIP file does not look like a valid ChatGPT or Claude export.");
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");

  for (let idx = 0; idx < totalEntries; idx++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(cdOffset + 10, true);
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const fileName = decoder.decode(
      bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen)
    );

    if (fileName.toLowerCase().endsWith("conversations.json")) {
      if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
        throw new Error("Corrupted ZIP entry for conversations.json.");
      }
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedSlice = bytes.slice(dataStart, dataStart + compressedSize);

      if (compressionMethod === 0) {
        return decoder.decode(compressedSlice);
      }
      if (compressionMethod === 8) {
        if (typeof DecompressionStream === "undefined") {
          throw new Error(
            "Your browser cannot unzip files directly. Unzip it first and upload conversations.json."
          );
        }
        const stream = new Blob([compressedSlice])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        return await new Response(stream).text();
      }
      throw new Error("Unsupported ZIP compression method. Unzip and upload conversations.json.");
    }

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  throw new Error("Could not find conversations.json inside that ZIP file.");
}

export async function parseAIExportFile(file: File): Promise<ExportParseResult> {
  const lowerName = file.name.toLowerCase();
  let rawText = "";

  if (lowerName.endsWith(".zip")) {
    const buffer = await file.arrayBuffer();
    rawText = await extractConversationsJsonFromZip(buffer);
  } else {
    rawText = await file.text();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error("Could not read JSON. Make sure you chose conversations.json or an export .zip.");
  }

  const items: Array<Record<string, unknown>> = Array.isArray(parsedJson)
    ? parsedJson
    : typeof parsedJson === "object" &&
      parsedJson !== null &&
      Array.isArray((parsedJson as { conversations?: unknown }).conversations)
    ? ((parsedJson as { conversations: Array<Record<string, unknown>> }).conversations)
    : [];

  if (items.length === 0) {
    throw new Error("No conversations found inside that export file.");
  }

  const first = items[0] ?? {};
  const isClaude = Array.isArray(first.chat_messages);
  const provider = isClaude ? "claude" : "chatgpt";
  const displayName = isClaude ? "Claude" : "ChatGPT";

  let totalPrompts = 0;
  let correctionCount = 0;
  let earliestMs = Number.POSITIVE_INFINITY;
  const hourCounts = new Array<number>(24).fill(0);
  const dayCounts = new Array<number>(7).fill(0);
  const monthlyActivity = new Array<number>(12).fill(0);
  const monthlyTopics: string[] = new Array<string>(12).fill("");
  const activeDates = new Set<string>();
  const categoryBuckets = new Map<
    string,
    { id: string; name: string; accent: string; count: number; highlights: string[] }
  >();
  const quarterBuckets: Record<"Q1" | "Q2" | "Q3" | "Q4", Map<string, { count: number; sample: string }>> = {
    Q1: new Map(),
    Q2: new Map(),
    Q3: new Map(),
    Q4: new Map(),
  };
  const phraseCounts = new Map<string, number>();
  const titles: string[] = [];

  let latestNightMinutes = -1;
  let latestBedtime = "";

  for (const item of items) {
    const rawTitle = String(item.title || item.name || "").trim();
    const userMessages = extractUserMessages(item);
    const firstSnippet = userMessages[0]?.slice(0, 120) || "";
    const combinedForClassify = `${rawTitle} ${firstSnippet}`.trim();
    const matchedCat = classifyTextCategory(combinedForClassify);

    const cleanHighlight = !isUntitled(rawTitle)
      ? cleanTag(rawTitle, 5, 36)
      : cleanTag(firstSnippet, 5, 36);

    if (cleanHighlight && titles.length < 12) {
      titles.push(cleanHighlight);
    }

    const catBucket = categoryBuckets.get(matchedCat.id) ?? {
      id: matchedCat.id,
      name: matchedCat.name,
      accent: matchedCat.accent,
      count: 0,
      highlights: [],
    };
    catBucket.count += 1;
    if (
      cleanHighlight &&
      catBucket.highlights.length < 10 &&
      !catBucket.highlights.some((h) => h.toLowerCase() === cleanHighlight.toLowerCase())
    ) {
      catBucket.highlights.push(cleanHighlight);
    }
    categoryBuckets.set(matchedCat.id, catBucket);

    if (userMessages.length > 0) {
      totalPrompts += userMessages.length;
      for (const msg of userMessages) {
        if (CORRECTION_PATTERNS.some((re) => re.test(msg))) {
          correctionCount += 1;
        }
        collectPhraseCounts(msg, phraseCounts);
      }
    } else {
      let msgCount = 0;
      if (Array.isArray(item.chat_messages)) {
        msgCount = item.chat_messages.length;
      } else if (item.mapping && typeof item.mapping === "object") {
        msgCount = Object.keys(item.mapping as Record<string, unknown>).length;
      } else {
        msgCount = 4;
      }
      totalPrompts += Math.max(1, Math.round(msgCount / 2));
    }

    let tsMs = 0;
    if (typeof item.create_time === "number") {
      tsMs = item.create_time * 1000;
    } else if (typeof item.created_at === "string") {
      tsMs = Date.parse(item.created_at);
    } else if (typeof item.update_time === "number") {
      tsMs = item.update_time * 1000;
    }

    if (Number.isFinite(tsMs) && tsMs > 0) {
      if (tsMs < earliestMs) earliestMs = tsMs;
      const dt = new Date(tsMs);
      const hr = dt.getHours();
      const min = dt.getMinutes();
      const monthIdx = dt.getMonth();
      hourCounts[hr] += 1;
      dayCounts[dt.getDay()] += 1;
      monthlyActivity[monthIdx] += 1;
      if (!monthlyTopics[monthIdx] && cleanHighlight) {
        monthlyTopics[monthIdx] = cleanHighlight;
      }
      activeDates.add(dt.toISOString().slice(0, 10));

      const q: "Q1" | "Q2" | "Q3" | "Q4" =
        monthIdx <= 2 ? "Q1" : monthIdx <= 5 ? "Q2" : monthIdx <= 8 ? "Q3" : "Q4";
      const qEntry = quarterBuckets[q].get(matchedCat.name) ?? {
        count: 0,
        sample: cleanHighlight || `${matchedCat.name} chats`,
      };
      qEntry.count += 1;
      if (cleanHighlight && !qEntry.sample) qEntry.sample = cleanHighlight;
      quarterBuckets[q].set(matchedCat.name, qEntry);

      if (hr >= 22 || hr <= 4) {
        const shifted = hr <= 4 ? (hr + 24) * 60 + min : hr * 60 + min;
        if (shifted > latestNightMinutes) {
          latestNightMinutes = shifted;
          const h12 = hr % 12 === 0 ? 12 : hr % 12;
          const ampm = hr >= 12 ? "PM" : "AM";
          latestBedtime = `${String(h12).padStart(2, "0")}:${String(min).padStart(2, "0")} ${ampm}`;
        }
      }
    }
  }

  let peakHour = 21;
  let peakVal = -1;
  for (let h = 0; h < 24; h++) {
    if (hourCounts[h] > peakVal) {
      peakVal = hourCounts[h];
      peakHour = h;
    }
  }
  const h12 = peakHour % 12 === 0 ? 12 : peakHour % 12;
  const ampm = peakHour >= 12 ? "PM" : "AM";
  const goldenHour = peakVal > 0 ? `${h12}:00 ${ampm}` : undefined;

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  let favDayIdx = 4;
  let favDayVal = -1;
  for (let d = 0; d < 7; d++) {
    if (dayCounts[d] > favDayVal) {
      favDayVal = dayCounts[d];
      favDayIdx = d;
    }
  }

  // Compute real longest consecutive-day streak
  const sortedDates = Array.from(activeDates).sort();
  let longestStreak = sortedDates.length > 0 ? 1 : 0;
  let currentStreak = longestStreak;
  for (let i = 1; i < sortedDates.length; i++) {
    const prevMs = Date.parse(sortedDates[i - 1]);
    const currMs = Date.parse(sortedDates[i]);
    const diffDays = Math.round((currMs - prevMs) / 86400000);
    if (diffDays === 1) {
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 1;
    }
  }

  const lifeCategories: LifeCategoryShowcase[] = normalizeLifeCategories(
    Array.from(categoryBuckets.values()).map((b) => ({
      id: b.id,
      name: b.name,
      weight: b.count,
      chats_estimate: b.count,
      accent: b.accent,
      highlights: b.highlights,
    }))
  );

  const QUARTER_MONTHS: Record<"Q1" | "Q2" | "Q3" | "Q4", string> = {
    Q1: "January to March",
    Q2: "April to June",
    Q3: "July to September",
    Q4: "October to December",
  };
  const QUARTER_SLOT_META: Record<
    "Q1" | "Q2" | "Q3" | "Q4",
    Array<{ idx: number; month: string }>
  > = {
    Q1: [
      { idx: 0, month: "Jan" },
      { idx: 1, month: "Feb" },
      { idx: 2, month: "Mar" },
    ],
    Q2: [
      { idx: 3, month: "Apr" },
      { idx: 4, month: "May" },
      { idx: 5, month: "Jun" },
    ],
    Q3: [
      { idx: 6, month: "Jul" },
      { idx: 7, month: "Aug" },
      { idx: 8, month: "Sep" },
    ],
    Q4: [
      { idx: 9, month: "Oct" },
      { idx: 10, month: "Nov" },
      { idx: 11, month: "Dec" },
    ],
  };
  const seasonalEras: SeasonalEra[] = (["Q1", "Q2", "Q3", "Q4"] as const).map((q, idx) => {
    const sortedQ = Array.from(quarterBuckets[q].entries()).sort((a, b) => b[1].count - a[1].count);
    const topQ = sortedQ[0];
    const fallback = lifeCategories[idx % Math.max(1, lifeCategories.length)];
    const monthBreakdown = QUARTER_SLOT_META[q].map(({ idx: mIdx, month }) => ({
      month,
      topic:
        monthlyTopics[mIdx] ||
        (monthlyActivity[mIdx] > 0 ? topQ?.[0] || "Regular chats" : "No chats that month"),
    }));
    return {
      quarter: q,
      months: QUARTER_MONTHS[q],
      headline_category: topQ?.[0] || fallback?.name || "Everyday AI",
      highlight: topQ?.[1]?.sample || fallback?.highlights?.[0] || "Steady AI chats",
      month_breakdown: monthBreakdown,
    };
  });

  const topPurposes = lifeCategories.slice(0, 4).map((c) => ({
    label: c.name,
    pct: c.share_pct,
  }));

  const firstSeenIso = Number.isFinite(earliestMs)
    ? new Date(earliestMs).toISOString().slice(0, 10)
    : undefined;

  const account: AIAccount = {
    id: crypto.randomUUID(),
    user_id: "export",
    provider,
    surface: "chat",
    tier: "free",
    verified_source: "export",
    first_seen_date: firstSeenIso,
    monthly_activity: monthlyActivity,
    account_label: displayName,
    sessions_count: items.length,
    prompts_count: totalPrompts,
    tokens_estimated: totalPrompts * 420,
    context_budget_tokens: 64000,
    sync_enabled: true,
    last_synced_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  const topPhrases = Array.from(phraseCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([phrase]) => phrase);

  return {
    account,
    insights: {
      golden_hour: goldenHour,
      favorite_day: favDayVal > 0 ? dayNames[favDayIdx] : undefined,
      latest_bedtime: latestBedtime || undefined,
      longest_streak_days: longestStreak || undefined,
      monthly_activity: monthlyActivity,
      life_categories: lifeCategories,
      seasonal_eras: seasonalEras,
      top_purposes: topPurposes,
      top_phrases: topPhrases.length > 0 ? topPhrases : undefined,
      overused_phrase: topPhrases[0],
      correction_count: correctionCount > 0 ? correctionCount : undefined,
      discography: titles.slice(0, 4),
    },
  };
}
