import { z } from "zod";

export const PAID_ONLY_PROVIDERS = new Set([
  "claude_code",
  "codex",
  "devin",
  "midjourney",
]);

export function isPaidOnlyProvider(providerId: string): boolean {
  return PAID_ONLY_PROVIDERS.has(providerId.toLowerCase());
}

export const PROVIDERS = [
  { id: "chatgpt", name: "ChatGPT", surface: "chat", desc: "OpenAI chat & reasoning" },
  { id: "claude", name: "Claude", surface: "chat", desc: "Anthropic chat & writing" },
  { id: "gemini", name: "Gemini", surface: "chat", desc: "Google Gemini" },
  { id: "deepseek", name: "DeepSeek", surface: "chat", desc: "DeepSeek R1 / V3" },
  { id: "perplexity", name: "Perplexity", surface: "chat", desc: "AI answer & research engine" },
  { id: "grok", name: "Grok", surface: "chat", desc: "xAI assistant" },
  { id: "claude_code", name: "Claude Code", surface: "coding_agent", desc: "Anthropic terminal agent" },
  { id: "codex", name: "OpenAI Codex", surface: "coding_agent", desc: "OpenAI coding agent" },
  { id: "antigravity", name: "Antigravity", surface: "coding_agent", desc: "Agentic IDE" },
  { id: "copilot", name: "GitHub Copilot", surface: "coding_agent", desc: "GitHub coding assistant" },
] as const;

export const KNOWN_AI_SERVICES: Record<string, { name: string; surface: "chat" | "coding_agent"; defaultTopic: string }> = {
  chatgpt: { name: "ChatGPT", surface: "chat", defaultTopic: "Reasoning & Learning" },
  openai: { name: "ChatGPT", surface: "chat", defaultTopic: "Reasoning & Learning" },
  claude: { name: "Claude", surface: "chat", defaultTopic: "Writing & Coding" },
  anthropic: { name: "Claude", surface: "chat", defaultTopic: "Writing & Coding" },
  gemini: { name: "Gemini", surface: "chat", defaultTopic: "Research & Everyday" },
  bard: { name: "Gemini", surface: "chat", defaultTopic: "Research & Everyday" },
  deepseek: { name: "DeepSeek", surface: "chat", defaultTopic: "Math & Logic" },
  perplexity: { name: "Perplexity", surface: "chat", defaultTopic: "Research & Sources" },
  grok: { name: "Grok", surface: "chat", defaultTopic: "Real-Time & News" },
  mistral: { name: "Mistral", surface: "chat", defaultTopic: "General & Coding" },
  "le chat": { name: "Mistral Le Chat", surface: "chat", defaultTopic: "General & Coding" },
  poe: { name: "Poe", surface: "chat", defaultTopic: "Multi-Model Chat" },
  "meta ai": { name: "Meta AI", surface: "chat", defaultTopic: "Everyday Chat" },
  llama: { name: "Meta Llama", surface: "chat", defaultTopic: "Everyday Chat" },
  pi: { name: "Pi", surface: "chat", defaultTopic: "Personal Coaching" },
  "character.ai": { name: "Character.AI", surface: "chat", defaultTopic: "Creative Roleplay" },
  characterai: { name: "Character.AI", surface: "chat", defaultTopic: "Creative Roleplay" },
  qwen: { name: "Qwen", surface: "chat", defaultTopic: "Reasoning & Coding" },
  kimi: { name: "Kimi", surface: "chat", defaultTopic: "Long Document Reading" },
  manus: { name: "Manus", surface: "chat", defaultTopic: "Autonomous Tasks" },
  notebooklm: { name: "NotebookLM", surface: "chat", defaultTopic: "Study & Audio Notes" },
  midjourney: { name: "Midjourney", surface: "chat", defaultTopic: "Image Creation" },
  suno: { name: "Suno", surface: "chat", defaultTopic: "Music Generation" },
  elevenlabs: { name: "ElevenLabs", surface: "chat", defaultTopic: "Voice & Audio" },
  runway: { name: "Runway", surface: "chat", defaultTopic: "Video Creation" },
  cursor: { name: "Cursor", surface: "coding_agent", defaultTopic: "AI Code Editor" },
  windsurf: { name: "Windsurf", surface: "coding_agent", defaultTopic: "AI Code Editor" },
  lovable: { name: "Lovable", surface: "coding_agent", defaultTopic: "App Building" },
  bolt: { name: "Bolt.new", surface: "coding_agent", defaultTopic: "App Building" },
  v0: { name: "v0", surface: "coding_agent", defaultTopic: "UI Generation" },
  replit: { name: "Replit Agent", surface: "coding_agent", defaultTopic: "App Building" },
  devin: { name: "Devin", surface: "coding_agent", defaultTopic: "Autonomous Engineering" },
  "claude code": { name: "Claude Code", surface: "coding_agent", defaultTopic: "Repo Engineering" },
  codex: { name: "OpenAI Codex", surface: "coding_agent", defaultTopic: "CLI Engineering" },
  antigravity: { name: "Antigravity", surface: "coding_agent", defaultTopic: "Agentic IDE" },
  copilot: { name: "GitHub Copilot", surface: "coding_agent", defaultTopic: "Inline Coding" },
  phind: { name: "Phind", surface: "coding_agent", defaultTopic: "Dev Search" },
  you: { name: "You.com", surface: "chat", defaultTopic: "AI Search" },
};

export function validateCustomAIService(rawInput: string): {
  valid: boolean;
  normalizedId: string;
  displayName: string;
  surface: "chat" | "coding_agent";
  reason?: string;
} {
  const cleaned = rawInput.trim();
  if (cleaned.length < 2 || cleaned.length > 60 || /[<>`"'\\]/.test(cleaned)) {
    return {
      valid: false,
      normalizedId: "",
      displayName: "",
      surface: "chat",
      reason: "Enter a valid AI service name (2 to 60 characters, no special script characters).",
    };
  }
  const key = cleaned.toLowerCase();
  const exact = KNOWN_AI_SERVICES[key];
  if (exact) {
    return {
      valid: true,
      normalizedId: key.replace(/[^a-z0-9]+/g, "_"),
      displayName: exact.name,
      surface: exact.surface,
    };
  }

  // Partial match against known AI services
  for (const [knownKey, meta] of Object.entries(KNOWN_AI_SERVICES)) {
    if (key.includes(knownKey) || knownKey.includes(key)) {
      return {
        valid: true,
        normalizedId: knownKey.replace(/[^a-z0-9]+/g, "_"),
        displayName: meta.name,
        surface: meta.surface,
      };
    }
  }

  return {
    valid: false,
    normalizedId: "",
    displayName: "",
    surface: "chat",
    reason: `"${cleaned}" was not recognized as an AI service. Try Perplexity, Grok, Mistral, Poe, Cursor, Windsurf, Lovable, Bolt, v0, NotebookLM, or Meta AI.`,
  };
}

export type ProviderId = string;
export type SurfaceType = "chat" | "coding_agent";
export type TierType = "free" | "paid" | "team";
export type ExperienceMode = "everyday" | "technical";
export type CapsuleCategory = "persona" | "project" | "rules" | "workflow" | "memory";

export const accountSchema = z.object({
  provider: z.string().min(1).max(60),
  surface: z.enum(["chat", "coding_agent"]),
  tier: z.enum(["free", "paid", "team"]),
  paid_months: z.coerce.number().int().min(0).max(12).optional(),
  spend_usd: z.coerce.number().min(0).max(100000).optional(),
  verified_source: z.enum(["export", "tap", "extension", "manual"]).optional(),
  purpose: z.string().max(60).optional(),
  first_seen_date: z.string().max(64).optional(),
  email_address: z.string().max(120).optional(),
  monthly_activity: z.array(z.number().int().min(0)).length(12).optional(),
  account_label: z.string().min(1, "Label is required").max(100),
  sessions_count: z.coerce.number().int().min(0).max(1000000),
  prompts_count: z.coerce.number().int().min(0).max(10000000),
  tokens_estimated: z.coerce.number().int().min(0).max(500000000),
});

export const capsuleSchema = z.object({
  title: z.string().min(1, "Title is required").max(120),
  category: z.enum(["persona", "project", "rules", "workflow", "memory"]),
  priority: z.coerce.number().int().min(1).max(5),
  content: z.string().min(1, "Content is required").max(2000),
});

export interface AIAccount {
  id: string;
  user_id: string;
  provider: ProviderId;
  surface: SurfaceType;
  tier: TierType;
  paid_months?: number;
  spend_usd?: number;
  verified_source?: "export" | "tap" | "extension" | "manual";
  purpose?: string;
  first_seen_date?: string;
  email_address?: string;
  monthly_activity?: number[];
  account_label: string;
  sessions_count: number;
  prompts_count: number;
  tokens_estimated: number;
  context_budget_tokens: number;
  sync_enabled: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export interface ContextCapsule {
  id: string;
  user_id: string;
  title: string;
  category: CapsuleCategory;
  priority: number;
  content: string;
  is_active: boolean;
  created_at: string;
}

export interface LifeCategoryShowcase {
  id: string;
  name: string;
  share_pct: number;
  chats_estimate: number;
  accent: string;
  highlights: string[];
}

export interface SeasonalEra {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  months: string;
  headline_category: string;
  highlight: string;
  month_breakdown?: Array<{ month: string; topic: string }>;
}

export interface DeterministicStatus {
  code: string;
  title: string;
  badge: string;
  caption: string;
}

export type WrappedSlideKind =
  | "standard"
  | "title_2026"
  | "globe_pulse"
  | "first_chat_zoom"
  | "escalating_counter"
  | "global_rank"
  | "category_count"
  | "ranked_list"
  | "category_spotlight"
  | "seasonal_eras"
  | "relationship_status"
  | "thinking_age"
  | "thinking_place"
  | "throwbacks"
  | "trading_cards"
  | "ai_timeline"
  | "all_categories"
  | "ai_receipt"
  | "ai_twin"
  | "summary_poster"
  | "wrapped_party";

export interface WrappedSlide {
  id: string;
  title: string;
  setupLine?: string;
  stat: string;
  subtitle: string;
  detail?: string;
  accent: "indigo" | "violet" | "emerald" | "amber";
  kind?: WrappedSlideKind;
  counterTarget?: number;
  counterUnit?: string;
  items?: Array<{
    label: string;
    meta?: string;
    pct?: number;
    accent?: string;
    highlights?: string[];
  }>;
  pills?: string[];
  eras?: SeasonalEra[];
  statusBadge?: string;
}

export interface WrappedReportPayload {
  period_label: string;
  mode: ExperienceMode;
  archetype: string;
  archetype_tagline: string;
  headline: string;
  top_provider: string;
  top_tier: string;
  total_sessions: number;
  total_prompts: number;
  total_tokens: number;
  hours_saved: number;
  peak_window?: string;
  longest_streak_days?: number;
  golden_hour?: string;
  latest_bedtime?: string;
  correction_count?: number;
  top_phrases?: string[];
  favorite_day?: string;
  biggest_day?: string;
  overused_phrase?: string;
  repeated_correction?: string;
  time_machine?: string;
  discography?: string[];
  abandoned_project?: string;
  book_title?: string;
  club_name?: string;
  top_purposes?: Array<{ label: string; pct: number }>;
  life_categories?: LifeCategoryShowcase[];
  seasonal_eras?: SeasonalEra[];
  relationship_status?: DeterministicStatus;
  thinking_age?: { age: number; label: string; caption: string };
  prompt_style?: DeterministicStatus;
  throwback_memories?: string[];
  twin?: { city: string; country: string; trait: string; shared: string[] };
  sanctuary?: { place: string; time: string; vibe: string };
  global_rank?: {
    percentile: string;
    score: number;
    top_category_rank: string;
    badge: string;
  };
  total_spend_usd?: number;
  verified_accounts_count?: number;
  monthly_activity?: number[];
  first_seen_label?: string;
  peak_month?: string;
  tier_note: string;
  provider_breakdown: Array<{
    provider: string;
    display_name: string;
    surface: string;
    tier: string;
    account_label: string;
    prompts_count: number;
    sessions_count: number;
    share_pct: number;
  }>;
  coding_agents: Array<{
    provider: string;
    display_name: string;
    tier: string;
    prompts_count: number;
    share_pct: number;
  }>;
  slides: WrappedSlide[];
  share_card_text: string;
}

export interface CompiledSyncPayload {
  target_provider: ProviderId;
  target_tier: TierType;
  mode: ExperienceMode;
  fit_score: number;
  estimated_tokens: number;
  budget_tokens: number;
  compacted_count: number;
  handoff_prompt: string;
  agent_files: Record<string, string>;
  recommendations: string[];
}
