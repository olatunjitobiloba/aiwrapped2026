import { z } from "zod";

export const PROVIDERS = [
  { id: "claude", name: "Claude", surface: "chat", desc: "Anthropic web & desktop chat" },
  { id: "chatgpt", name: "ChatGPT", surface: "chat", desc: "OpenAI chat & GPTs" },
  { id: "gemini", name: "Gemini", surface: "chat", desc: "Google Gemini web & app" },
  { id: "deepseek", name: "DeepSeek", surface: "chat", desc: "DeepSeek R1 / V3 chat" },
  { id: "claude_code", name: "Claude Code", surface: "coding_agent", desc: "CLAUDE.md terminal agent" },
  { id: "codex", name: "OpenAI Codex", surface: "coding_agent", desc: "AGENTS.md coding agent" },
  { id: "antigravity", name: "Antigravity", surface: "coding_agent", desc: "GEMINI.md & skills IDE" },
  { id: "copilot", name: "GitHub Copilot", surface: "coding_agent", desc: ".github/copilot-instructions.md" },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];
export type SurfaceType = "chat" | "coding_agent";
export type TierType = "free" | "paid" | "team";
export type ExperienceMode = "everyday" | "technical";
export type CapsuleCategory = "persona" | "project" | "rules" | "workflow" | "memory";

export const accountSchema = z.object({
  provider: z.enum(["claude", "chatgpt", "gemini", "deepseek", "claude_code", "codex", "antigravity", "copilot"]),
  surface: z.enum(["chat", "coding_agent"]),
  tier: z.enum(["free", "paid", "team"]),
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

export interface WrappedSlide {
  id: string;
  title: string;
  stat: string;
  subtitle: string;
  accent: "indigo" | "violet" | "emerald" | "amber";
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
