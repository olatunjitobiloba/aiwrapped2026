import type {
  DeterministicStatus,
  LifeCategoryShowcase,
} from "./types";

const PLACEHOLDER_RE =
  /\b(unknown|n\/a|not available|no usage|no data|blank slate|unspecified|none|null|undefined|unsure|cannot determine|don't know)\b/i;

export function isPlaceholderText(val: string): boolean {
  return PLACEHOLDER_RE.test(val.trim());
}

export function cleanTag(
  raw: unknown,
  maxWords = 5,
  maxChars = 38,
  fallback = ""
): string {
  if (typeof raw !== "string") return fallback;
  const normalized = raw
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || isPlaceholderText(normalized)) return fallback;

  const words = normalized.split(" ").filter(Boolean);
  let clipped = words.slice(0, maxWords).join(" ");
  if (clipped.length > maxChars) {
    const trimmed = clipped.slice(0, maxChars).replace(/\s+\S*$/, "").trim();
    clipped = trimmed || clipped.slice(0, maxChars);
  }
  if (clipped.length < normalized.length) {
    clipped = clipped.replace(/\s+\b(and|or|of|the|for|to|with|in|on|at|a|an)$/i, "").trim();
  }
  return clipped || fallback;
}

export interface CanonicalCategoryMeta {
  id: string;
  name: string;
  accent: string;
  keywords: string[];
  aliases: string[];
}

export const CANONICAL_LIFE_CATEGORIES: CanonicalCategoryMeta[] = [
  {
    id: "technology",
    name: "Technology & Coding",
    accent: "#38BDF8",
    keywords: [
      "code", "bug", "api", "react", "python", "typescript", "app", "software",
      "cloud", "git", "ai", "server", "database", "terminal", "debug", "script",
    ],
    aliases: ["tech", "technology", "coding", "programming", "software", "engineering", "dev"],
  },
  {
    id: "career",
    name: "Career & Business",
    accent: "#818CF8",
    keywords: [
      "resume", "interview", "career", "job", "salary", "pitch", "client",
      "meeting", "strategy", "manager", "linkedin", "offer", "work", "business",
    ],
    aliases: ["career", "business", "work", "job", "professional", "leadership"],
  },
  {
    id: "finance",
    name: "Finance & Money",
    accent: "#34D399",
    keywords: [
      "budget", "tax", "invest", "stock", "crypto", "savings", "pricing",
      "revenue", "expense", "bank", "loan", "money", "wealth", "finance",
    ],
    aliases: ["finance", "money", "investing", "Wealth", "accounting", "tax"],
  },
  {
    id: "fashion",
    name: "Fashion & Style",
    accent: "#F472B6",
    keywords: [
      "outfit", "fashion", "wardrobe", "jacket", "shoes", "sneaker",
      "tailoring", "skincare", "grooming", "dress", "aesthetic", "style", "wear",
    ],
    aliases: ["fashion", "style", "clothing", "wardrobe", "grooming", "skincare"],
  },
  {
    id: "health",
    name: "Health & Fitness",
    accent: "#4ADE80",
    keywords: [
      "workout", "gym", "protein", "sleep", "running", "calories",
      "recovery", "posture", "supplement", "stretch", "health", "fitness",
    ],
    aliases: ["health", "fitness", "wellness", "gym", "nutrition", "sleep"],
  },
  {
    id: "science",
    name: "Science & Deep Dives",
    accent: "#60A5FA",
    keywords: [
      "physics", "biology", "neuroscience", "space", "quantum", "chemistry",
      "climate", "evolution", "research", "study", "theory", "brain", "science",
    ],
    aliases: ["science", "physics", "biology", "research", "nature", "history"],
  },
  {
    id: "lifestyle",
    name: "Lifestyle & Travel",
    accent: "#2DD4BF",
    keywords: [
      "travel", "flight", "hotel", "itinerary", "city", "weekend",
      "apartment", "routine", "morning", "habit", "gift", "packing", "lifestyle",
    ],
    aliases: ["lifestyle", "travel", "home", "routine", "living", "vacation"],
  },
  {
    id: "creative",
    name: "Creative & Media",
    accent: "#C084FC",
    keywords: [
      "story", "script", "video", "youtube", "reel", "film", "music",
      "lyrics", "book", "novel", "podcast", "caption", "hook", "writing",
    ],
    aliases: ["creative", "media", "writing", "content", "video", "music", "entertainment"],
  },
  {
    id: "design",
    name: "Design & Aesthetics",
    accent: "#FB7185",
    keywords: [
      "ui", "ux", "typography", "font", "figma", "shader", "after effects",
      "color", "layout", "motion", "brand", "poster", "design",
    ],
    aliases: ["design", "ui", "ux", "art", "visual", "aesthetics", "branding"],
  },
  {
    id: "education",
    name: "Learning & Study",
    accent: "#A5B4FC",
    keywords: [
      "exam", "flashcard", "lecture", "course", "math", "language",
      "explain", "concept", "lesson", "quiz", "textbook", "notes", "learn",
    ],
    aliases: ["learning", "study", "education", "school", "academic", "languages"],
  },
  {
    id: "projects",
    name: "Startups & Projects",
    accent: "#10B981",
    keywords: [
      "mvp", "launch", "saas", "landing page", "product", "user",
      "founder", "roadmap", "prototype", "hackathon", "ship", "startup",
    ],
    aliases: ["projects", "startups", "side projects", "product", "building"],
  },
  {
    id: "food",
    name: "Food & Cooking",
    accent: "#22D3EE",
    keywords: [
      "recipe", "dinner", "meal", "coffee", "bake", "spice", "kitchen",
      "chicken", "pasta", "restaurant", "grocery", "cook", "food",
    ],
    aliases: ["food", "cooking", "recipes", "kitchen", "drinks", "culinary"],
  },
  {
    id: "relationships",
    name: "People & Advice",
    accent: "#F9A8D4",
    keywords: [
      "friend", "dating", "partner", "family", "boundary", "text reply",
      "conversation", "birthday", "wedding", "social", "advice", "relationship",
    ],
    aliases: ["relationships", "people", "dating", "social", "communication", "family"],
  },
  {
    id: "philosophy",
    name: "Mindset & Faith",
    accent: "#C4B5FD",
    keywords: [
      "journal", "stoic", "faith", "bible", "prayer", "purpose",
      "focus", "discipline", "anxiety", "gratitude", "philosophy", "meaning",
    ],
    aliases: ["mindset", "faith", "philosophy", "reflection", "spirituality", "psychology"],
  },
  {
    id: "daily",
    name: "Everyday Decisions",
    accent: "#94A3B8",
    keywords: [
      "compare", "buy", "review", "fix", "schedule", "checklist",
      "quick", "best", "vs", "pick", "recommendation", "shopping",
    ],
    aliases: ["everyday", "daily", "shopping", "errands", "general", "decisions"],
  },
];

const EXTRA_ACCENTS = ["#38BDF8", "#818CF8", "#34D399", "#F472B6", "#60A5FA", "#C084FC", "#2DD4BF", "#FB7185"];

export function matchCanonicalCategory(rawName: string): CanonicalCategoryMeta | null {
  const lower = rawName.toLowerCase().trim();
  if (!lower) return null;

  for (const cat of CANONICAL_LIFE_CATEGORIES) {
    if (cat.id === lower || cat.name.toLowerCase() === lower) return cat;
    if (
      cat.aliases.some((alias) =>
        new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower)
      )
    ) {
      return cat;
    }
  }

  return null;
}

export function classifyTextCategory(text: string): CanonicalCategoryMeta {
  const lower = text.toLowerCase();
  let bestCat = CANONICAL_LIFE_CATEGORIES[CANONICAL_LIFE_CATEGORIES.length - 1];
  let bestScore = 0;

  for (const cat of CANONICAL_LIFE_CATEGORIES) {
    let score = 0;
    for (const kw of cat.keywords) {
      if (lower.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }

  return bestCat;
}

export function normalizeLifeCategories(
  rawCategories: Array<{
    id?: string;
    name: string;
    weight?: number;
    share_pct?: number;
    chats_estimate?: number;
    accent?: string;
    highlights?: string[];
  }>
): LifeCategoryShowcase[] {
  const map = new Map<
    string,
    {
      id: string;
      name: string;
      weight: number;
      chats: number;
      accent: string;
      highlights: string[];
    }
  >();

  rawCategories.forEach((raw, idx) => {
    const cleanName = cleanTag(raw.name, 4, 24);
    if (!cleanName) return;

    const canonical = matchCanonicalCategory(cleanName);
    const id = canonical?.id || raw.id || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const displayName = canonical?.name || cleanName;
    const accent = canonical?.accent || raw.accent || EXTRA_ACCENTS[idx % EXTRA_ACCENTS.length];
    const weight = Math.max(1, Number(raw.weight ?? raw.share_pct ?? 10) || 10);
    const chats = Math.max(1, Math.round(Number(raw.chats_estimate ?? weight * 2) || weight * 2));

    const cleanHighlights = (raw.highlights ?? [])
      .map((h) => cleanTag(h, 12, 80))
      .filter((h) => h.length > 1);

    const existing = map.get(id);
    if (existing) {
      existing.weight += weight;
      existing.chats += chats;
      for (const h of cleanHighlights) {
        if (
          existing.highlights.length < 10 &&
          !existing.highlights.some((e) => e.toLowerCase() === h.toLowerCase())
        ) {
          existing.highlights.push(h);
        }
      }
    } else {
      const unique: string[] = [];
      for (const h of cleanHighlights) {
        if (!unique.some((e) => e.toLowerCase() === h.toLowerCase())) {
          unique.push(h);
        }
      }
      map.set(id, {
        id,
        name: displayName,
        weight,
        chats,
        accent,
        highlights: unique.slice(0, 10),
      });
    }
  });

  const list = Array.from(map.values())
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 15);

  const totalWeight = Math.max(
    1,
    list.reduce((sum, item) => sum + item.weight, 0)
  );

  return list.map((item) => ({
    id: item.id,
    name: item.name,
    share_pct: Math.max(2, Math.round((item.weight / totalWeight) * 100)),
    chats_estimate: item.chats,
    accent: item.accent,
    highlights:
      item.highlights.length > 0 ? item.highlights : [`${item.name} deep dives`],
  }));
}

export function mergeLifeCategories(
  existing: LifeCategoryShowcase[] | undefined,
  incoming: LifeCategoryShowcase[] | undefined,
  existingWeight = 1,
  incomingWeight = 1
): LifeCategoryShowcase[] {
  const safeExistingScale = Math.max(1, Number(existingWeight) || 1);
  const safeIncomingScale = Math.max(1, Number(incomingWeight) || 1);

  const weightedExisting = (existing ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    weight: Math.max(1, Math.round(c.share_pct * safeExistingScale)),
    chats_estimate: c.chats_estimate,
    accent: c.accent,
    highlights: c.highlights,
  }));

  const weightedIncoming = (incoming ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    weight: Math.max(1, Math.round(c.share_pct * safeIncomingScale)),
    chats_estimate: c.chats_estimate,
    accent: c.accent,
    highlights: c.highlights,
  }));

  // Place whichever AI has higher overall activity first so its specific highlights are preserved first
  const combined =
    safeIncomingScale > safeExistingScale
      ? [...weightedIncoming, ...weightedExisting]
      : [...weightedExisting, ...weightedIncoming];

  if (combined.length === 0) return [];
  return normalizeLifeCategories(combined);
}

export function computeGlobalRank(input: {
  totalPrompts: number;
  categoryCount: number;
  longestStreakDays: number;
  topCategoryName: string;
}): {
  percentile: string;
  score: number;
  top_category_rank: string;
  badge: string;
} {
  const volumeScore = Math.min(42, Math.round(Math.log10(Math.max(40, input.totalPrompts)) * 12.2));
  const breadthScore = Math.min(28, input.categoryCount * 2.1);
  const streakScore = Math.min(29, Math.round(input.longestStreakDays * 0.72));
  const score = Math.max(68, Math.min(99, Math.round(volumeScore + breadthScore + streakScore)));

  // Higher mastery score -> lower (more exclusive) top-X% bracket
  const pctValue =
    score >= 96
      ? 0.5
      : score >= 92
      ? 1.2
      : score >= 88
      ? 2.1
      : score >= 82
      ? 3.8
      : score >= 76
      ? 6.4
      : 11.5;

  const catBracket = Math.max(1, Math.min(12, Math.round(pctValue * 1.1)));
  return {
    percentile: `Top ${pctValue}%`,
    score,
    top_category_rank: `Top ${catBracket}% in ${input.topCategoryName || "AI workflows"}`,
    badge: "GLOBAL AI RANK",
  };
}

export type BehaviorCode =
  | "LOYAL_DAILY"
  | "MULTI_TOPIC_HOPPER"
  | "LATE_NIGHT_DEEP"
  | "PROJECT_SHIPPER"
  | "TOUGH_EDITOR"
  | "CURIOUS_EXPLORER";

export type StyleCode =
  | "DIRECT"
  | "DEEP_SOCRATIC"
  | "ITERATIVE_CRITIC"
  | "BRAINSTORMER"
  | "VOICE_STREAM"
  | "FACT_CHECKER";

export function classifyRelationshipStatus(input: {
  accountCount: number;
  topProviderShare: number;
  categoryCount: number;
  isLateNight: boolean;
  behaviorCode?: BehaviorCode;
}): DeterministicStatus {
  if (input.accountCount >= 3 || (input.accountCount >= 2 && input.topProviderShare < 70)) {
    return {
      code: "MULTI_AI_BESTIES",
      title: "Group Chat Besties",
      badge: "YOU & EVERY AI",
      caption: "You didn't just have one AI companion, you kept a whole group chat on speed dial all year.",
    };
  }
  if (input.isLateNight || input.behaviorCode === "LATE_NIGHT_DEEP") {
    return {
      code: "DAY_AND_NIGHT_BESTIE",
      title: "24/7 Bestie",
      badge: "NO DAYS OFF",
      caption: "Daytime chaos plus deep midnight check-ins whenever a random thought wouldn't let you sleep.",
    };
  }
  if (input.behaviorCode === "TOUGH_EDITOR") {
    return {
      code: "HIGH_STANDARDS_DUO",
      title: "Brutally Honest Duo",
      badge: "NO FILTER",
      caption: "You never settled for 'good enough' and kept pushing until we both got it right.",
    };
  }
  if (input.behaviorCode === "PROJECT_SHIPPER") {
    return {
      code: "CO_CONSPIRATORS",
      title: "Partner in Crime",
      badge: "BUILT IT TOGETHER",
      caption: "You showed up with wild half-baked ideas and we turned them into real things all year.",
    };
  }
  if (input.categoryCount >= 8 || input.behaviorCode === "MULTI_TOPIC_HOPPER") {
    return {
      code: "UNFILTERED_CONFIDANT",
      title: "Everyday Confidant",
      badge: "NO LIMITS DUO",
      caption: "Zero boundaries: from tough builds to random 2-second life questions, you told AI everything.",
    };
  }
  return {
    code: "RIDE_OR_DIE",
    title: "Day-One Ride or Die",
    badge: "MAIN CHARACTER DUO",
    caption: "No hopping around: you locked in with one companion from start to finish all year.",
  };
}

export function classifyPersona(input: {
  categories: LifeCategoryShowcase[];
  isLateNight: boolean;
  behaviorCode?: BehaviorCode;
}): { title: string; clubName: string; tagline: string; bookTitle: string } {
  const topIds = input.categories.slice(0, 3).map((c) => c.id);

  if (input.categories.length >= 9 || input.behaviorCode === "MULTI_TOPIC_HOPPER") {
    return {
      title: "The Polymath",
      clubName: "Everything At Once Club",
      tagline: "From deep work to everyday life, no topic stayed off-limits.",
      bookTitle: "Wait Let Me Ask AI About That",
    };
  }
  if (input.isLateNight || input.behaviorCode === "LATE_NIGHT_DEEP") {
    return {
      title: "Midnight Architect",
      clubName: "2 AM Builders Club",
      tagline: "Your sharpest questions arrived after the rest of the day slowed down.",
      bookTitle: "One More Prompt Before Sleep",
    };
  }
  if (topIds.includes("fashion") || topIds.includes("design") || topIds.includes("creative")) {
    return {
      title: "Culture Curator",
      clubName: "High Taste Society",
      tagline: "You blended taste, ideas, and daily craft into one steady thread.",
      bookTitle: "Making Taste Measurable",
    };
  }
  if (topIds.includes("technology") || topIds.includes("projects")) {
    return {
      title: "Systems Builder",
      clubName: "Ship It Crew",
      tagline: "You used AI as a workshop for turning ideas into finished projects.",
      bookTitle: "Weekend Projects That Shipped",
    };
  }
  if (topIds.includes("science") || topIds.includes("education")) {
    return {
      title: "Deep Diver",
      clubName: "Rabbit Hole Guild",
      tagline: "One quick question never stayed one question for long.",
      bookTitle: "How One Question Became Fifty",
    };
  }
  if (topIds.includes("finance") || topIds.includes("career")) {
    return {
      title: "Life Strategist",
      clubName: "Long Game Collective",
      tagline: "You treated every decision, plan, and pitch like a playbook.",
      bookTitle: "Running Numbers at Midnight",
    };
  }
  return {
    title: "Focused Thinker",
    clubName: "Daily Clarity Club",
    tagline: "Steady habits across the whole year instead of random bursts.",
    bookTitle: "Twelve Months In The Loop",
  };
}

export function classifyThinkingAge(input: {
  categoryCount: number;
  topCategoryId?: string;
  styleCode?: StyleCode;
  isLateNight: boolean;
}): { age: number; label: string; caption: string } {
  if (input.topCategoryId === "philosophy" || input.topCategoryId === "finance") {
    return {
      age: 34,
      label: "AI Thinking Age",
      caption: "Structured planner energy with long-term clarity.",
    };
  }
  if (input.styleCode === "DEEP_SOCRATIC" || input.topCategoryId === "science") {
    return {
      age: 29,
      label: "AI Thinking Age",
      caption: "You rarely settle for the surface answer without asking why.",
    };
  }
  if (input.categoryCount >= 8 || input.styleCode === "BRAINSTORMER") {
    return {
      age: 22,
      label: "AI Thinking Age",
      caption: "Restless curiosity hopping across fresh ideas all year.",
    };
  }
  if (input.isLateNight) {
    return {
      age: 25,
      label: "AI Thinking Age",
      caption: "Night-owl energy turning late ideas into real momentum.",
    };
  }
  return {
    age: 26,
    label: "AI Thinking Age",
    caption: "Balanced mix of fast daily answers and deeper craft.",
  };
}

export function classifyPromptStyle(
  styleCode?: StyleCode,
  correctionCount = 12
): DeterministicStatus {
  if (styleCode === "ITERATIVE_CRITIC" || correctionCount >= 35) {
    return {
      code: "TOUGH_EDITOR",
      title: "Tough Editor",
      badge: "HIGH STANDARDS",
      caption: "You never accept draft one when draft three can be cleaner.",
    };
  }
  if (styleCode === "DEEP_SOCRATIC") {
    return {
      code: "SOCRATIC_THINKER",
      title: "Socratic Thinker",
      badge: "WHY CHAIN",
      caption: "Every answer sparks two sharper follow-up questions.",
    };
  }
  if (styleCode === "BRAINSTORMER") {
    return {
      code: "IDEA_MACHINE",
      title: "Idea Machine",
      badge: "HIGH VOLUME",
      caption: "You throw ten wild angles at the wall until the best one sticks.",
    };
  }
  if (styleCode === "VOICE_STREAM") {
    return {
      code: "STREAM_THINKER",
      title: "Stream Thinker",
      badge: "OUT LOUD",
      caption: "You think through messy ideas live and sort them mid-chat.",
    };
  }
  if (styleCode === "FACT_CHECKER") {
    return {
      code: "PROOF_SEEKER",
      title: "Proof Seeker",
      badge: "VERIFY FIRST",
      caption: "You ask for sources, tradeoffs, and edge cases before deciding.",
    };
  }
  return {
    code: "DIRECT_COMMANDER",
    title: "Direct Commander",
    badge: "NO FLUFF",
    caption: "Short prompts, clear goals, zero wasted words.",
  };
}
