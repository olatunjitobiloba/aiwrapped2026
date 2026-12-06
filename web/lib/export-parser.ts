"use client";

import type { AIAccount, WrappedReportPayload } from "./types";

export interface ExportParseResult {
  account: AIAccount;
  insights: Partial<WrappedReportPayload>;
}

const TOPIC_KEYWORDS: Array<{ label: string; words: string[] }> = [
  {
    label: "Coding & Debugging",
    words: ["code", "bug", "error", "api", "react", "python", "typescript", "sql", "function", "css", "git", "deploy"],
  },
  {
    label: "Learning & Explaining",
    words: ["explain", "why", "how", "learn", "study", "understand", "concept", "math", "physics", "history"],
  },
  {
    label: "Writing & Emails",
    words: ["write", "email", "draft", "essay", "blog", "summary", "summarize", "rewrite", "pitch", "letter"],
  },
  {
    label: "Work & Brainstorming",
    words: ["plan", "idea", "strategy", "project", "meeting", "roadmap", "business", "marketing", "design"],
  },
];

function classifyTitle(title: string): string {
  const lower = title.toLowerCase();
  let best = "Everyday Quick Answers";
  let bestHits = 0;
  for (const bucket of TOPIC_KEYWORDS) {
    const hits = bucket.words.reduce((acc, w) => (lower.includes(w) ? acc + 1 : acc), 0);
    if (hits > bestHits) {
      bestHits = hits;
      best = bucket.label;
    }
  }
  return best;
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
  let earliestMs = Number.POSITIVE_INFINITY;
  const hourCounts = new Array<number>(24).fill(0);
  const dayCounts = new Array<number>(7).fill(0);
  const monthlyActivity = new Array<number>(12).fill(0);
  const activeDates = new Set<string>();
  const topicCounts: Record<string, number> = {};
  const titles: string[] = [];

  let latestNightMinutes = -1;
  let latestBedtime = "";

  for (const item of items) {
    const title = String(item.title || item.name || "Untitled chat").trim();
    if (title && title !== "Untitled chat" && titles.length < 12) {
      titles.push(title);
    }

    const topic = classifyTitle(title);
    topicCounts[topic] = (topicCounts[topic] ?? 0) + 1;

    let msgCount = 0;
    if (Array.isArray(item.chat_messages)) {
      msgCount = item.chat_messages.length;
    } else if (item.mapping && typeof item.mapping === "object") {
      msgCount = Object.keys(item.mapping as Record<string, unknown>).length;
    } else {
      msgCount = 4;
    }
    totalPrompts += Math.max(1, Math.round(msgCount / 2));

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
      hourCounts[hr] += 1;
      dayCounts[dt.getDay()] += 1;
      monthlyActivity[dt.getMonth()] += 1;
      activeDates.add(dt.toISOString().slice(0, 10));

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

  const totalTopicHits = Math.max(
    1,
    Object.values(topicCounts).reduce((a, b) => a + b, 0)
  );
  const topPurposes = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, count]) => ({
      label,
      pct: Math.max(5, Math.round((count / totalTopicHits) * 100)),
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
    account_label: `${displayName} (Exported History)`,
    sessions_count: items.length,
    prompts_count: totalPrompts,
    tokens_estimated: totalPrompts * 420,
    context_budget_tokens: 64000,
    sync_enabled: true,
    last_synced_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  return {
    account,
    insights: {
      golden_hour: goldenHour,
      favorite_day: favDayVal > 0 ? dayNames[favDayIdx] : undefined,
      latest_bedtime: latestBedtime || undefined,
      longest_streak_days: longestStreak || undefined,
      monthly_activity: monthlyActivity,
      top_purposes: topPurposes,
      discography: titles.slice(0, 4),
    },
  };
}
