import {
  isPaidOnlyProvider,
  validateCustomAIService,
  type AIAccount,
  type LifeCategoryShowcase,
  type SeasonalEra,
  type WrappedReportPayload,
} from "./types";
import {
  classifyPersona,
  classifyPromptStyle,
  classifyRelationshipStatus,
  classifyThinkingAge,
  cleanTag,
  normalizeLifeCategories,
  type BehaviorCode,
  type StyleCode,
} from "./wrapped-classifier";

export const AIWRAPPED_MEMORY_PROMPT = `IMPORTANT: Audit our ENTIRE 2026 history across every month (January through December). Do NOT over-index on the last two weeks or blindly guess the current month as peak unless it truly has the most conversations. Self-check every number, earliest topic, and peak month twice against real timestamps or memory before answering.

Check every area of life we talked about: Technology & Coding, Career & Business, Finance & Money, Fashion & Style, Health & Fitness, Science, Lifestyle & Travel, Creative & Media, Design, Learning & Study, Startups & Projects, Food & Cooking, People & Advice, Mindset & Faith, Everyday Decisions, or any other category.

Return ONLY one valid JSON code block. Keep every string ultra-short (2 to 5 words max per highlight). NEVER write "Unknown" or "N/A" (use "" or 0 if unsure):

\`\`\`json
{
  "ai_name": "Your exact name (ChatGPT, Claude, Gemini, DeepSeek, Grok, Claude Code, Codex, Cursor)",
  "estimated_chats": 0,
  "estimated_questions": 0,
  "behavior_code": "ONE OF: LOYAL_DAILY | MULTI_TOPIC_HOPPER | LATE_NIGHT_DEEP | PROJECT_SHIPPER | TOUGH_EDITOR | CURIOUS_EXPLORER",
  "style_code": "ONE OF: DIRECT | DEEP_SOCRATIC | ITERATIVE_CRITIC | BRAINSTORMER | VOICE_STREAM | FACT_CHECKER",
  "peak_hour_24": 22,
  "late_night_time": "2:15 AM",
  "favorite_weekday": "Thursday",
  "peak_month_num": 10,
  "first_topic_of_year": "2 to 5 word earliest real topic from your earliest 2026 chats",
  "top_phrases": ["2 to 4 words", "2 to 4 words", "2 to 4 words"],
  "unfinished_project": "2 to 4 word side idea",
  "quarterly_eras": [
    { "q": "Q1", "category": "Category name", "focus": "2 to 5 word Q1 highlight" },
    { "q": "Q2", "category": "Category name", "focus": "2 to 5 word Q2 highlight" },
    { "q": "Q3", "category": "Category name", "focus": "2 to 5 word Q3 highlight" },
    { "q": "Q4", "category": "Category name", "focus": "2 to 5 word Q4 highlight" }
  ],
  "categories": [
    {
      "name": "Category Name (up to 15 categories I actually used)",
      "weight": 30,
      "highlights": [
        "7 to 10 short specific topics (2 to 5 words each)",
        "topic 2",
        "topic 3",
        "topic 4",
        "topic 5",
        "topic 6",
        "topic 7"
      ]
    }
  ]
}
\`\`\``;

export interface ParsedMemoryImport {
  account: AIAccount;
  insights: Partial<WrappedReportPayload>;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const QUARTER_MONTHS: Record<"Q1" | "Q2" | "Q3" | "Q4", string> = {
  Q1: "January to March",
  Q2: "April to June",
  Q3: "July to September",
  Q4: "October to December",
};

const VALID_BEHAVIORS = new Set<BehaviorCode>([
  "LOYAL_DAILY",
  "MULTI_TOPIC_HOPPER",
  "LATE_NIGHT_DEEP",
  "PROJECT_SHIPPER",
  "TOUGH_EDITOR",
  "CURIOUS_EXPLORER",
]);

const VALID_STYLES = new Set<StyleCode>([
  "DIRECT",
  "DEEP_SOCRATIC",
  "ITERATIVE_CRITIC",
  "BRAINSTORMER",
  "VOICE_STREAM",
  "FACT_CHECKER",
]);

function formatHour12(hour24: number): string {
  const h = ((Math.round(hour24) % 24) + 24) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h12}:00 ${ampm}`;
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

  const rawAiName = cleanTag(obj.ai_name || obj.provider || obj.ai, 4, 28, "ChatGPT");
  const serviceCheck = validateCustomAIService(rawAiName);
  const providerId = serviceCheck.valid ? serviceCheck.normalizedId : "chatgpt";
  const displayName = serviceCheck.valid ? serviceCheck.displayName : rawAiName;
  const surface = serviceCheck.valid ? serviceCheck.surface : "chat";

  const rawPlan = cleanTag(obj.plan || obj.tier, 3, 20, "free").toLowerCase();
  const tier =
    isPaidOnlyProvider(providerId) ||
    rawPlan.includes("paid") ||
    rawPlan.includes("pro") ||
    rawPlan.includes("plus") ||
    rawPlan.includes("max")
      ? "paid"
      : "free";

  // Parse categories (new multi-category format OR fallback from legacy top_purposes + discography)
  const rawCategoriesInput: Array<{ name: string; weight?: number; highlights?: string[] }> = [];
  if (Array.isArray(obj.categories)) {
    for (const c of obj.categories) {
      if (!c || typeof c !== "object") continue;
      const rec = c as Record<string, unknown>;
      const name = cleanTag(rec.name || rec.category, 4, 24);
      if (!name) continue;
      const weight = Number(rec.weight ?? rec.pct ?? rec.share ?? 10);
      const highlights = Array.isArray(rec.highlights)
        ? rec.highlights.map((h) => cleanTag(h, 6, 38)).filter(Boolean)
        : [];
      rawCategoriesInput.push({ name, weight, highlights });
    }
  }

  if (rawCategoriesInput.length === 0 && Array.isArray(obj.top_purposes)) {
    for (const p of obj.top_purposes) {
      if (!p || typeof p !== "object") continue;
      const rec = p as Record<string, unknown>;
      const name = cleanTag(rec.label || rec.topic, 4, 24);
      if (!name) continue;
      rawCategoriesInput.push({
        name,
        weight: Number(rec.pct ?? rec.percent ?? 20),
        highlights: [`${name} sessions`],
      });
    }
  }

  const lifeCategories: LifeCategoryShowcase[] = normalizeLifeCategories(rawCategoriesInput);

  // Parse 4 seasonal quarters cleanly
  const rawEras = Array.isArray(obj.quarterly_eras) ? obj.quarterly_eras : [];
  const seasonalEras: SeasonalEra[] = (["Q1", "Q2", "Q3", "Q4"] as const).map((q, idx) => {
    const match = rawEras.find(
      (item) =>
        item &&
        typeof item === "object" &&
        String((item as Record<string, unknown>).q || "").toUpperCase() === q
    ) as Record<string, unknown> | undefined;

    const fallbackCat = lifeCategories[idx % Math.max(1, lifeCategories.length)];
    const headlineCategory =
      cleanTag(match?.category, 3, 22) || fallbackCat?.name || "Everyday AI";
    const highlight =
      cleanTag(match?.focus || match?.highlight, 5, 36) ||
      fallbackCat?.highlights?.[0] ||
      `${headlineCategory} deep dive`;

    return {
      quarter: q,
      months: QUARTER_MONTHS[q],
      headline_category: headlineCategory,
      highlight,
    };
  });

  const rawBehavior = String(obj.behavior_code || "").trim().toUpperCase() as BehaviorCode;
  const behaviorCode = VALID_BEHAVIORS.has(rawBehavior) ? rawBehavior : undefined;

  const rawStyle = String(obj.style_code || "").trim().toUpperCase() as StyleCode;
  const styleCode = VALID_STYLES.has(rawStyle) ? rawStyle : undefined;

  const peakHourRaw = Number(obj.peak_hour_24);
  const hasPeakHour = Number.isFinite(peakHourRaw) && peakHourRaw >= 0 && peakHourRaw <= 23;
  const isLateNight = hasPeakHour ? peakHourRaw >= 22 || peakHourRaw <= 4 : false;
  const goldenHour =
    (hasPeakHour ? formatHour12(peakHourRaw) : "") ||
    cleanTag(obj.golden_hour, 3, 18);

  const latestBedtime = cleanTag(obj.late_night_time || obj.latest_bedtime, 3, 18);
  const favoriteDay = cleanTag(obj.favorite_weekday || obj.favorite_day, 2, 16);

  const peakMonthNum = Number(obj.peak_month_num);
  const peakMonth =
    Number.isFinite(peakMonthNum) && peakMonthNum >= 1 && peakMonthNum <= 12
      ? MONTH_NAMES[Math.round(peakMonthNum) - 1]
      : cleanTag(obj.peak_month, 2, 16);

  const topPhrases = Array.isArray(obj.top_phrases)
    ? obj.top_phrases.map((p) => cleanTag(p, 5, 30)).filter(Boolean).slice(0, 3)
    : [];

  const discography = Array.isArray(obj.discography)
    ? obj.discography.map((d) => cleanTag(d, 4, 28)).filter(Boolean).slice(0, 4)
    : [];

  const firstTopic = cleanTag(obj.first_topic_of_year, 5, 36) || seasonalEras[0]?.highlight;
  const abandonedProject = cleanTag(
    obj.unfinished_project || obj.abandoned_project,
    4,
    30
  );

  // Deterministic Spotify-style persona, relationship status, thinking age, and prompt style
  const persona = classifyPersona({
    categories: lifeCategories,
    isLateNight,
    behaviorCode,
  });

  const relationshipStatus = classifyRelationshipStatus({
    accountCount: 1,
    topProviderShare: 100,
    categoryCount: lifeCategories.length,
    isLateNight,
    behaviorCode,
  });

  const thinkingAge = classifyThinkingAge({
    categoryCount: lifeCategories.length,
    topCategoryId: lifeCategories[0]?.id,
    styleCode,
    isLateNight,
  });

  const promptStyle = classifyPromptStyle(styleCode);

  const topPurposes = lifeCategories.slice(0, 4).map((cat) => ({
    label: cat.name,
    pct: cat.share_pct,
  }));

  const estChats = Number(obj.estimated_chats ?? obj.sessions_count ?? 0);
  const estQuestions = Number(obj.estimated_questions ?? obj.prompts_count ?? 0);
  const safeChats = Number.isFinite(estChats) && estChats > 0 ? Math.round(estChats) : 0;
  const safeQuestions =
    Number.isFinite(estQuestions) && estQuestions > 0 ? Math.round(estQuestions) : 0;

  const insights: Partial<WrappedReportPayload> = {
    archetype: persona.title,
    archetype_tagline: persona.tagline,
    club_name: persona.clubName,
    book_title: persona.bookTitle,
    life_categories: lifeCategories,
    seasonal_eras: seasonalEras,
    relationship_status: relationshipStatus,
    thinking_age: thinkingAge,
    prompt_style: promptStyle,
    top_purposes: topPurposes.length > 0 ? topPurposes : undefined,
    discography:
      discography.length > 0
        ? discography
        : lifeCategories.slice(0, 4).map((c) => c.highlights[0] || c.name),
    first_seen_label: firstTopic || undefined,
    time_machine: `Q1: ${seasonalEras[0]?.headline_category || "Early sparks"} -> Q4: ${
      seasonalEras[3]?.headline_category || "Full momentum"
    }.`,
  };

  if (topPhrases.length > 0) {
    insights.top_phrases = topPhrases;
    insights.overused_phrase = topPhrases[0];
  }
  if (abandonedProject) insights.abandoned_project = abandonedProject;
  if (goldenHour) {
    insights.golden_hour = goldenHour;
    insights.peak_window = goldenHour;
  }
  if (latestBedtime) insights.latest_bedtime = latestBedtime;
  if (favoriteDay) insights.favorite_day = favoriteDay;
  if (peakMonth) insights.peak_month = peakMonth;

  const account: AIAccount = {
    id: crypto.randomUUID(),
    user_id: "memory",
    provider: providerId,
    surface,
    tier,
    paid_months: tier === "paid" ? 12 : 0,
    verified_source: "export",
    purpose: lifeCategories[0]?.name || "Full Year Memory",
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
