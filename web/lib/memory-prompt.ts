import {
  isPaidOnlyProvider,
  validateCustomAIService,
  type AIAccount,
  type WrappedReportPayload,
} from "./types";

export const AIWRAPPED_MEMORY_PROMPT = `Look at everything you know about me from our past chats, coding sessions, and saved memory. I want to generate my 2026 AIwrapped story.

Return ONLY one JSON code block with this exact structure (keep every line short and punchy; never write "Unknown" or "no data available", leave a string "" or number 0 if unsure):

\`\`\`json
{
  "ai_name": "Your name (e.g. ChatGPT, Claude, Gemini, DeepSeek, Grok, Claude Code, Codex, Cursor)",
  "plan": "free or paid",
  "estimated_questions": 0,
  "archetype": "2 to 4 word persona title",
  "club_name": "Short 3 to 4 word club name",
  "book_title": "Funny 4 to 7 word book title",
  "top_phrases": ["short phrase 1", "short phrase 2", "short phrase 3"],
  "repeated_correction": "3 to 6 word correction I repeat",
  "abandoned_project": "2 to 4 word side project",
  "discography": ["Topic 1", "Topic 2", "Topic 3"],
  "time_machine": "Short 8 to 12 word before-vs-now summary",
  "golden_hour": "Time like 11:15 PM",
  "latest_bedtime": "Time like 2:30 AM",
  "favorite_day": "Weekday",
  "peak_month": "Single month name like October",
  "top_purposes": [
    { "label": "Coding & Debugging", "pct": 45 },
    { "label": "Learning & Ideas", "pct": 30 },
    { "label": "Writing & Work", "pct": 25 }
  ]
}
\`\`\``;

export interface ParsedMemoryImport {
  account: AIAccount;
  insights: Partial<WrappedReportPayload>;
}

const PLACEHOLDER_RE =
  /\b(unknown|n\/a|not available|no usage|no data|blank slate|unspecified|none yet|unavailable)\b/i;

export function isPlaceholderOrUnknown(val: string): boolean {
  return PLACEHOLDER_RE.test(val.trim());
}

export function clampWords(val: string, maxWords: number, maxChars: number): string {
  const words = val.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  let clipped = words.slice(0, maxWords).join(" ");
  if (clipped.length > maxChars) {
    clipped = clipped.slice(0, maxChars).replace(/\s+\S*$/, "").trim() || clipped.slice(0, maxChars);
  }
  return clipped;
}

function cleanString(
  val: unknown,
  fallback = "",
  maxWords = 16,
  maxChars = 110
): string {
  if (typeof val !== "string") return fallback;
  const cleaned = val.replace(/[\u2014\u2013]/g, "-").replace(/\s+/g, " ").trim();
  if (!cleaned || isPlaceholderOrUnknown(cleaned)) return fallback;
  return clampWords(cleaned, maxWords, maxChars);
}

function cleanStringArray(
  val: unknown,
  maxItems = 4,
  maxWords = 5,
  maxChars = 36
): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanString(item, "", maxWords, maxChars))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Paste your AI's reply first.");
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error(
      "Could not find the JSON block in that reply. Copy your AI's full reply and try again."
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
      "Invalid JSON formatting. Ask your AI for the JSON block only and paste again."
    );
  }
}

export function parseAIMemoryReply(rawReply: string): ParsedMemoryImport {
  const obj = extractJsonObject(rawReply);

  const rawAiName = cleanString(obj.ai_name || obj.provider || obj.ai, "ChatGPT", 4, 32);
  const serviceCheck = validateCustomAIService(rawAiName);
  const providerId = serviceCheck.valid ? serviceCheck.normalizedId : "chatgpt";
  const displayName = serviceCheck.valid ? serviceCheck.displayName : rawAiName;
  const surface = serviceCheck.valid ? serviceCheck.surface : "chat";

  const rawPlan = cleanString(obj.plan || obj.tier, "free", 3, 20).toLowerCase();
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
      const label = cleanString(rec.label || rec.topic, "", 4, 28);
      const pct = Number(rec.pct ?? rec.percent ?? 0);
      if (!label || !Number.isFinite(pct) || pct <= 0) return null;
      return { label, pct: Math.min(100, Math.round(pct)) };
    })
    .filter((x): x is { label: string; pct: number } => Boolean(x))
    .slice(0, 4);

  const topPhrases = cleanStringArray(obj.top_phrases, 3, 5, 30);
  const discography = cleanStringArray(obj.discography, 4, 4, 28);

  const insights: Partial<WrappedReportPayload> = {};
  const archetype = cleanString(obj.archetype, "", 4, 28);
  if (archetype) insights.archetype = archetype;

  const clubName = cleanString(obj.club_name, "", 5, 32);
  if (clubName) insights.club_name = clubName;

  const bookTitle = cleanString(obj.book_title, "", 8, 54);
  if (bookTitle) insights.book_title = bookTitle;

  if (topPhrases.length > 0) {
    insights.top_phrases = topPhrases;
    insights.overused_phrase = topPhrases[0];
  }

  const repeatedCorrection = cleanString(obj.repeated_correction, "", 6, 40);
  if (repeatedCorrection) insights.repeated_correction = repeatedCorrection;

  const abandonedProject = cleanString(obj.abandoned_project, "", 5, 36);
  if (abandonedProject) insights.abandoned_project = abandonedProject;

  if (discography.length > 0) insights.discography = discography;

  const timeMachine = cleanString(obj.time_machine, "", 16, 110);
  if (timeMachine) insights.time_machine = timeMachine;

  const goldenHour = cleanString(obj.golden_hour, "", 3, 18);
  if (goldenHour) {
    insights.golden_hour = goldenHour;
    insights.peak_window = goldenHour;
  }

  const latestBedtime = cleanString(obj.latest_bedtime, "", 3, 18);
  if (latestBedtime) insights.latest_bedtime = latestBedtime;

  const favoriteDay = cleanString(obj.favorite_day, "", 2, 16);
  if (favoriteDay) insights.favorite_day = favoriteDay;

  const peakMonth = cleanString(obj.peak_month, "", 2, 16);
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
    purpose: topPurposes[0]?.label || "AI Memory",
    account_label: displayName,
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
