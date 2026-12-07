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
  isPlaceholderText,
  normalizeLifeCategories,
  type BehaviorCode,
  type StyleCode,
} from "./wrapped-classifier";

export const AIWRAPPED_MEMORY_PROMPT = `TAKE YOUR TIME: Think step by step and do a deep, honest, full-year audit of EVERY conversation, saved memory, custom instruction, and project we shared from January 1 to December 7, 2026 (NOT just the last 2 weeks).

RETRIEVAL INSTRUCTIONS (CRITICAL):
- Scan EVERY \`[2026-MM-DD]\` timestamped entry in your Saved Memories / Model Set Context from \`[2026-01-...]\` to \`[2026-12-...]\`, Custom Instructions, Project memories, and your recent conversation buffer.
- If you are Claude or Gemini with an active past-chat search tool, run separate searches for early-year (Jan-Mar), mid-year (May-Aug), and late-year (Sep-Dec) topics.
You may write a brief 4-line Q1-Q4 scratchpad first, then output ONE final \`\`\`json code block.

VIBE & VOICE (CRITICAL):
Write this like two close friends flipping through a 2026 Time Machine / Rewind together, NOT a stiff coworker performance review! I treated you like a daily companion and confidant, so make "throwback_memories" and highlights sound warm, funny, nostalgic, and ultra-personal ("Remember when we...", "Be honest, did you ever finish...", "Our wildest midnight rabbit hole...").

ACCURACY RULES:
1. EXACT SPELLING: Copy every unique name, technical/biological term, project title, or acronym letter-for-letter (e.g. "Irukandji"). Never alter spellings.
2. COUNT REAL VOLUME ACCURATELY: Do NOT guess low numbers or leave "estimated_chats" or "estimated_questions" at 0! Count ALL 2026 conversations across every month (usually 150-400+ threads for active users) and multiply by realistic user turns per thread (typically 10-20 user messages per thread -> often 1,500-4,500+ total questions). Set "history_coverage" to "FULL_YEAR" if you searched all of 2026, or "RECENT_ONLY" if you can only see recent weeks.
3. STRICT CALENDAR SEASONS & MONTHLY SLOTS (NEVER MIX OR INVENT):
   - Fill EVERY month in each season separately inside "months":
     * Q1 ("Jan", "Feb", "Mar"): ONLY what happened in Jan, Feb, and Mar respectively. If no \`[2026-MM-DD]\` memory or chat is visible for a specific month, set that month to "" (empty string). NEVER write "Outside memory window", "Out of context window", "No chats", "Light chats", or any placeholder phrase, and NEVER let a busy February replace Jan or Mar.
     * Q2 ("Apr", "May", "Jun"): ONLY Apr, May, Jun topics (internships, courses, labs, projects).
     * Q3 ("Jul", "Aug", "Sep"): ONLY Jul, Aug, Sep topics.
     * Q4 ("Oct", "Nov", "Dec"): ONLY Oct, Nov, Dec topics (do NOT guess December as peak month unless December genuinely beats every earlier month).
4. FULL-YEAR REWIND MEMORIES: Pick 1 real memory from Early 2026 (Jan-Apr), 1 from Mid 2026 (May-Aug), and 1 from Late 2026 (Sep-Dec) across totally different topics that will make me laugh and say "Bro, we actually did that!"
5. COMPLETE THOUGHTS & ZERO GUESSING: Write complete 3-to-8-word highlights (never stop mid-phrase on "and"/"of"). Leave peak_hour_24/late_night_time/favorite_weekday empty unless visible in timestamps.

Return ONE valid \`\`\`json code block at the end. NEVER write "Unknown" or "N/A":

\`\`\`json
{
  "ai_name": "Your exact name (ChatGPT, Claude, Gemini, DeepSeek, Grok, Claude Code, Codex, Cursor)",
  "history_coverage": "FULL_YEAR",
  "estimated_chats": 220,
  "estimated_questions": 2400,
  "behavior_code": "ONE OF: LOYAL_DAILY | MULTI_TOPIC_HOPPER | LATE_NIGHT_DEEP | PROJECT_SHIPPER | TOUGH_EDITOR | CURIOUS_EXPLORER",
  "style_code": "ONE OF: DIRECT | DEEP_SOCRATIC | ITERATIVE_CRITIC | BRAINSTORMER | VOICE_STREAM | FACT_CHECKER",
  "peak_hour_24": null,
  "late_night_time": "",
  "favorite_weekday": "",
  "peak_month_num": null,
  "first_topic_of_year": "Specific earliest real Jan/early-2026 topic or course",
  "throwback_memories": [
    "Early 2026 (Jan-Apr): Remember when you asked about [specific early topic]?",
    "Mid 2026 (May-Aug): Remember working on [specific mid-year topic/project]?",
    "Late 2026 (Sep-Dec): Did you ever finish [specific recent project/topic]?"
  ],
  "top_phrases": ["my real catchphrase 1", "my real catchphrase 2"],
  "unfinished_project": "Specific real side project/idea left open",
  "quarterly_eras": [
    {
      "q": "Q1",
      "category": "Main Jan-Mar theme",
      "months": { "Jan": "Specific Jan topic", "Feb": "Specific Feb topic", "Mar": "Specific Mar topic" }
    },
    {
      "q": "Q2",
      "category": "Main Apr-Jun theme",
      "months": { "Apr": "Specific Apr topic", "May": "Specific May topic", "Jun": "Specific Jun topic" }
    },
    {
      "q": "Q3",
      "category": "Main Jul-Sep theme",
      "months": { "Jul": "Specific Jul topic", "Aug": "Specific Aug topic", "Sep": "Specific Sep topic" }
    },
    {
      "q": "Q4",
      "category": "Main Oct-Dec theme",
      "months": { "Oct": "Specific Oct topic", "Nov": "Specific Nov topic", "Dec": "Specific Dec topic" }
    }
  ],
  "categories": [
    {
      "name": "Specific Category Name (up to 15 categories I actually used)",
      "weight": 30,
      "highlights": [
        "7 to 10 complete, specific 3-to-8-word highlights from this category"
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

  const fenceMatches = Array.from(trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi));
  const candidate =
    fenceMatches.length > 0
      ? fenceMatches[fenceMatches.length - 1][1].trim()
      : trimmed;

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

function parseFlexibleCount(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim().toLowerCase();
    const kMatch = trimmed.match(/([\d,.]+)\s*k\b/);
    if (kMatch) {
      const n = Number(kMatch[1].replace(/,/g, ""));
      return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) : 0;
    }
    const digits = trimmed.replace(/[^\d.]/g, "");
    const parsed = Number(digits);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  }
  return 0;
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
        ? rec.highlights.map((h) => cleanTag(h, 12, 80)).filter(Boolean)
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

  // Parse 4 seasonal quarters strictly chronologically with explicit verified-only month slots
  const QUARTER_SLOTS: Record<"Q1" | "Q2" | "Q3" | "Q4", [string, string, string]> = {
    Q1: ["Jan", "Feb", "Mar"],
    Q2: ["Apr", "May", "Jun"],
    Q3: ["Jul", "Aug", "Sep"],
    Q4: ["Oct", "Nov", "Dec"],
  };
  const MISSING_MONTH_RE =
    /outside memory|context window|memory window|out of context|no chats|light chats|quiet month|cannot see|not visible|no record/i;
  const rawEras = Array.isArray(obj.quarterly_eras) ? obj.quarterly_eras : [];
  const seasonalEras: SeasonalEra[] = (["Q1", "Q2", "Q3", "Q4"] as const).map((q) => {
    const match = rawEras.find(
      (item) =>
        item &&
        typeof item === "object" &&
        String((item as Record<string, unknown>).q || "").toUpperCase() === q
    ) as Record<string, unknown> | undefined;

    const headlineCategory = cleanTag(match?.category, 5, 36);
    const monthsMap =
      match?.months && typeof match.months === "object" && !Array.isArray(match.months)
        ? (match.months as Record<string, unknown>)
        : null;

    const slots = QUARTER_SLOTS[q];
    const monthBreakdown = slots
      .map((mName, mIdx) => {
        const candidate =
          monthsMap?.[mName] ??
          monthsMap?.[mName.toLowerCase()] ??
          (mIdx === 1 ? match?.focus ?? match?.highlight : "");
        const cleaned = cleanTag(candidate, 8, 56);
        if (!cleaned || MISSING_MONTH_RE.test(cleaned)) return null;
        return { month: mName, topic: cleaned };
      })
      .filter((item): item is { month: string; topic: string } => item !== null);

    const rawFocus = cleanTag(match?.focus || match?.highlight, 10, 68);
    const safeFocus = rawFocus && !MISSING_MONTH_RE.test(rawFocus) ? rawFocus : "";
    const firstPopulated =
      safeFocus ||
      monthBreakdown[0]?.topic ||
      (q === "Q1" ? "Picked up momentum in later months" : "Active conversations");

    return {
      quarter: q,
      months: QUARTER_MONTHS[q],
      headline_category: headlineCategory || (q === "Q1" ? "Early 2026" : "Active Period"),
      highlight: firstPopulated,
      month_breakdown: monthBreakdown,
    };
  });

  const rawBehavior = String(obj.behavior_code || "").trim().toUpperCase() as BehaviorCode;
  const behaviorCode = VALID_BEHAVIORS.has(rawBehavior) ? rawBehavior : undefined;

  const rawStyle = String(obj.style_code || "").trim().toUpperCase() as StyleCode;
  const styleCode = VALID_STYLES.has(rawStyle) ? rawStyle : undefined;

  const peakHourRaw =
    obj.peak_hour_24 === null || obj.peak_hour_24 === "" ? NaN : Number(obj.peak_hour_24);
  const hasPeakHour = Number.isFinite(peakHourRaw) && peakHourRaw >= 0 && peakHourRaw <= 23;
  const isLateNight = hasPeakHour ? peakHourRaw >= 22 || peakHourRaw <= 4 : false;
  const goldenHour =
    (hasPeakHour ? formatHour12(peakHourRaw) : "") ||
    cleanTag(obj.golden_hour, 5, 24);

  const latestBedtime = cleanTag(obj.late_night_time || obj.latest_bedtime, 3, 18);
  const favoriteDay = cleanTag(obj.favorite_weekday || obj.favorite_day, 2, 16);

  // Guard against AI lazily guessing December (month 12) in early December without multi-month proof
  const currentMonth1Based = new Date().getMonth() + 1;
  const currentDayOfMonth = new Date().getDate();
  const peakMonthNum =
    obj.peak_month_num === null || obj.peak_month_num === "" ? NaN : Number(obj.peak_month_num);
  let peakMonth =
    Number.isFinite(peakMonthNum) && peakMonthNum >= 1 && peakMonthNum <= 12
      ? MONTH_NAMES[Math.round(peakMonthNum) - 1]
      : cleanTag(obj.peak_month, 2, 16);
  if (peakMonth === "December" && currentMonth1Based === 12 && currentDayOfMonth <= 15) {
    peakMonth = "";
  }

  const throwbackMemories = Array.isArray(obj.throwback_memories)
    ? obj.throwback_memories
        .map((m) => (typeof m === "string" ? m.replace(/[\u2014\u2013]/g, "-").trim() : ""))
        .filter((m) => m.length > 6 && !isPlaceholderText(m))
        .slice(0, 4)
    : [];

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

  const rawChats = parseFlexibleCount(obj.estimated_chats ?? obj.sessions_count ?? 0);
  const rawQuestions = parseFlexibleCount(
    obj.estimated_questions ?? obj.prompts_count ?? 0
  );
  const isRecentOnly =
    String(obj.history_coverage || "").toUpperCase() === "RECENT_ONLY";
  const safeChats = rawChats > 0 ? rawChats : Math.max(12, lifeCategories.length * 4);
  // Preserve real count (scaling unrealistic sub-6x turns/chat estimates, RECENT_ONLY horizon, & 0s cleanly)
  const scaledRecent = isRecentOnly ? Math.max(rawQuestions, rawChats * 14, 2000) : rawQuestions;
  const safeQuestions =
    scaledRecent > 0
      ? rawChats >= 25 && scaledRecent < rawChats * 6
        ? Math.max(scaledRecent, rawChats * 12)
        : scaledRecent
      : rawChats > 0
      ? rawChats * 12
      : 0;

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

  if (throwbackMemories.length > 0) insights.throwback_memories = throwbackMemories;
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

const SIDEBAR_MONTH_MAP: Array<{ re: RegExp; monthIdx: number; label: string }> = [
  { re: /^january\b/i, monthIdx: 0, label: "Jan" },
  { re: /^february\b/i, monthIdx: 1, label: "Feb" },
  { re: /^march\b/i, monthIdx: 2, label: "Mar" },
  { re: /^april\b/i, monthIdx: 3, label: "Apr" },
  { re: /^may\b/i, monthIdx: 4, label: "May" },
  { re: /^june\b/i, monthIdx: 5, label: "Jun" },
  { re: /^july\b/i, monthIdx: 6, label: "Jul" },
  { re: /^august\b/i, monthIdx: 7, label: "Aug" },
  { re: /^september\b/i, monthIdx: 8, label: "Sep" },
  { re: /^october\b/i, monthIdx: 9, label: "Oct" },
  { re: /^november\b/i, monthIdx: 10, label: "Nov" },
  { re: /^december\b/i, monthIdx: 11, label: "Dec" },
];

const SIDEBAR_NOISE_RE =
  /^(today|yesterday|previous 7 days|previous 30 days|new chat|search chats|library|gpts|explore|projects|upgrade|chatgpt|gemini|claude)$/i;

/**
 * Extracts real monthly topics and thread count from copied ChatGPT/Claude sidebar text.
 */
export function parseSidebarTranscript(
  rawText: string,
  providerId: AIAccount["provider"] = "chatgpt"
): ParsedMemoryImport {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2 && l.length <= 120);

  if (lines.length < 3) {
    throw new Error("Paste at least a few copied sidebar chat titles first.");
  }

  let activeMonthIdx = 11;
  const monthlyActivity = new Array<number>(12).fill(0);
  const monthlyTopics: string[][] = Array.from({ length: 12 }, () => []);
  const allTitles: string[] = [];

  for (const line of lines) {
    if (SIDEBAR_NOISE_RE.test(line)) continue;
    const monthMatch = SIDEBAR_MONTH_MAP.find((m) => m.re.test(line));
    if (monthMatch) {
      activeMonthIdx = monthMatch.monthIdx;
      continue;
    }
    const clean = cleanTag(line, 8, 56);
    if (!clean) continue;
    allTitles.push(clean);
    monthlyActivity[activeMonthIdx] += 1;
    if (monthlyTopics[activeMonthIdx].length < 4) {
      monthlyTopics[activeMonthIdx].push(clean);
    }
  }

  if (allTitles.length === 0) {
    throw new Error("No chat titles found in that pasted sidebar text.");
  }

  const sessionsCount = allTitles.length;
  const promptsCount = sessionsCount * 12;
  const slots: Array<{ q: "Q1" | "Q2" | "Q3" | "Q4"; months: Array<{ idx: number; label: string }> }> = [
    { q: "Q1", months: [{ idx: 0, label: "Jan" }, { idx: 1, label: "Feb" }, { idx: 2, label: "Mar" }] },
    { q: "Q2", months: [{ idx: 3, label: "Apr" }, { idx: 4, label: "May" }, { idx: 5, label: "Jun" }] },
    { q: "Q3", months: [{ idx: 6, label: "Jul" }, { idx: 7, label: "Aug" }, { idx: 8, label: "Sep" }] },
    { q: "Q4", months: [{ idx: 9, label: "Oct" }, { idx: 10, label: "Nov" }, { idx: 11, label: "Dec" }] },
  ];

  const seasonalEras: SeasonalEra[] = slots.map(({ q, months }) => ({
    quarter: q,
    months: QUARTER_MONTHS[q],
    headline_category: monthlyTopics[months[0].idx][0] || monthlyTopics[months[1].idx][0] || "Sidebar History",
    highlight: monthlyTopics[months[0].idx][0] || monthlyTopics[months[1].idx][0] || "Active chats",
    month_breakdown: months
      .map((m) => {
        const topic = monthlyTopics[m.idx][0] || (monthlyActivity[m.idx] > 0 ? "Active chats" : "");
        return topic ? { month: m.label, topic } : null;
      })
      .filter((item): item is { month: string; topic: string } => item !== null),
  }));

  const displayName =
    providerId === "claude" ? "Claude" : providerId === "gemini" ? "Gemini" : "ChatGPT";

  return {
    account: {
      id: crypto.randomUUID(),
      user_id: "sidebar",
      provider: providerId,
      surface: "chat",
      tier: "free",
      paid_months: 0,
      verified_source: "export",
      purpose: allTitles[0],
      account_label: displayName,
      sessions_count: sessionsCount,
      prompts_count: promptsCount,
      tokens_estimated: promptsCount * 420,
      context_budget_tokens: 8000,
      sync_enabled: true,
      last_synced_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
    insights: {
      monthly_activity: monthlyActivity,
      seasonal_eras: seasonalEras,
      first_seen_label: monthlyTopics[0][0] || allTitles[allTitles.length - 1],
    },
  };
}
