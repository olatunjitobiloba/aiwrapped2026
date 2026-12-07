import {
  isPaidOnlyProvider,
  validateCustomAIService,
  type AIAccount,
  type WrappedReportPayload,
} from "./types";

export const AIWRAPPED_MEMORY_PROMPT = `Look at everything you know about me from our past chats, coding sessions, and your saved memory. I want to generate my 2026 AIwrapped story.

Return ONLY one JSON code block with this exact structure (no extra commentary outside the code block, and be honest and specific to our real history):

\`\`\`json
{
  "ai_name": "Your exact AI name (e.g. ChatGPT, Claude, Gemini, DeepSeek, Grok, Claude Code, Codex, Cursor)",
  "plan": "free or paid",
  "archetype": "2 to 4 word title for how I use AI",
  "club_name": "Fun club name for my AI style",
  "book_title": "Funny book title summarizing my year with you",
  "top_phrases": ["phrase I say often 1", "phrase 2", "phrase 3"],
  "repeated_correction": "How I usually correct or steer you",
  "abandoned_project": "My most ambitious side project or idea",
  "discography": ["Real project or topic 1", "Project or topic 2", "Project or topic 3"],
  "time_machine": "One sentence comparing how I used you earlier vs now",
  "golden_hour": "Time of day I work with you most (e.g. 10:30 PM)",
  "latest_bedtime": "Latest time I seem to chat or code (e.g. 02:15 AM)",
  "favorite_day": "Day of week I use you most",
  "peak_month": "Month we worked together most",
  "top_purposes": [
    { "label": "Coding & Debugging", "pct": 45 },
    { "label": "Learning & Explaining", "pct": 30 },
    { "label": "Writing & Ideas", "pct": 25 }
  ]
}
\`\`\``;

export interface ParsedMemoryImport {
  account: AIAccount;
  insights: Partial<WrappedReportPayload>;
}

function cleanString(val: unknown, fallback = ""): string {
  if (typeof val !== "string") return fallback;
  return val.replace(/[\u2014\u2013]/g, "-").trim().slice(0, 220);
}

function cleanStringArray(val: unknown, maxItems = 4): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanString(item))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Paste your AI's reply first.");
  }

  // Strip ```json ... ``` or ``` ... ``` fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error(
      "Could not find the JSON block in that reply. Make sure you copied your AI's full response."
    );
  }

  const jsonSlice = candidate
    .slice(firstBrace, lastBrace + 1)
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/,\s*([}\]])/g, "$1");

  try {
    const parsed = JSON.parse(jsonSlice);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected a JSON object.");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error(
      "That reply had invalid JSON formatting. Ask your AI to return only the JSON code block and paste it again."
    );
  }
}

export function parseAIMemoryReply(rawReply: string): ParsedMemoryImport {
  const obj = extractJsonObject(rawReply);

  const rawAiName = cleanString(obj.ai_name || obj.provider || obj.ai, "ChatGPT");
  const serviceCheck = validateCustomAIService(rawAiName);
  const providerId = serviceCheck.valid ? serviceCheck.normalizedId : "chatgpt";
  const displayName = serviceCheck.valid ? serviceCheck.displayName : rawAiName;
  const surface = serviceCheck.valid ? serviceCheck.surface : "chat";

  const rawPlan = cleanString(obj.plan || obj.tier, "free").toLowerCase();
  const tier =
    isPaidOnlyProvider(providerId) ||
    rawPlan.includes("paid") ||
    rawPlan.includes("pro") ||
    rawPlan.includes("plus") ||
    rawPlan.includes("max")
      ? "paid"
      : "free";

  const topPurposesRaw = Array.isArray(obj.top_purposes) ? obj.top_purposes : [];
  const topPurposes = topPurposesRaw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const rec = item as Record<string, unknown>;
      const label = cleanString(rec.label || rec.topic);
      const pct = Number(rec.pct ?? rec.percent ?? 0);
      if (!label || !Number.isFinite(pct) || pct <= 0) return null;
      return { label, pct: Math.min(100, Math.round(pct)) };
    })
    .filter((x): x is { label: string; pct: number } => Boolean(x))
    .slice(0, 4);

  const topPhrases = cleanStringArray(obj.top_phrases, 3);
  const discography = cleanStringArray(obj.discography, 4);

  const insights: Partial<WrappedReportPayload> = {};
  const archetype = cleanString(obj.archetype);
  if (archetype) insights.archetype = archetype;

  const clubName = cleanString(obj.club_name);
  if (clubName) insights.club_name = clubName;

  const bookTitle = cleanString(obj.book_title);
  if (bookTitle) insights.book_title = bookTitle;

  if (topPhrases.length > 0) {
    insights.top_phrases = topPhrases;
    insights.overused_phrase = topPhrases[0];
  }

  const repeatedCorrection = cleanString(obj.repeated_correction);
  if (repeatedCorrection) insights.repeated_correction = repeatedCorrection;

  const abandonedProject = cleanString(obj.abandoned_project);
  if (abandonedProject) insights.abandoned_project = abandonedProject;

  if (discography.length > 0) insights.discography = discography;

  const timeMachine = cleanString(obj.time_machine);
  if (timeMachine) insights.time_machine = timeMachine;

  const goldenHour = cleanString(obj.golden_hour);
  if (goldenHour) {
    insights.golden_hour = goldenHour;
    insights.peak_window = goldenHour;
  }

  const latestBedtime = cleanString(obj.latest_bedtime);
  if (latestBedtime) insights.latest_bedtime = latestBedtime;

  const favoriteDay = cleanString(obj.favorite_day);
  if (favoriteDay) insights.favorite_day = favoriteDay;

  const peakMonth = cleanString(obj.peak_month);
  if (peakMonth) insights.peak_month = peakMonth;

  if (topPurposes.length > 0) insights.top_purposes = topPurposes;

  const estChats = Number(obj.estimated_chats ?? obj.sessions_count ?? 0);
  const estQuestions = Number(obj.estimated_questions ?? obj.prompts_count ?? 0);
  const safeChats = Number.isFinite(estChats) && estChats > 0 ? Math.round(estChats) : 0;
  const safeQuestions =
    Number.isFinite(estQuestions) && estQuestions > 0 ? Math.round(estQuestions) : 0;

  const account: AIAccount = {
    id: crypto.randomUUID(),
    user_id: "memory",
    provider: providerId,
    surface,
    tier,
    paid_months: tier === "paid" ? 12 : 0,
    verified_source: "export",
    purpose: topPurposes[0]?.label || "Memory Import",
    account_label: `${displayName} (From AI memory)`,
    sessions_count: safeChats,
    prompts_count: safeQuestions,
    tokens_estimated: safeQuestions * 420,
    context_budget_tokens: tier === "paid" ? 64000 : 8000,
    sync_enabled: true,
    last_synced_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  return { account, insights };
}
