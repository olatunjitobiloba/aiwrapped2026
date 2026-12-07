export interface AILauncher {
  id: "chatgpt" | "claude" | "gemini" | "perplexity" | "grok" | "deepseek";
  name: string;
  supportsPrefill: boolean;
  baseUrl: string;
  buildUrl: (encodedPrompt: string) => string;
}

export const AIWRAPPED_URL_PROMPT = `Audit our 2026 chats (Jan-Dec) using your memory, saved facts, and any chat search tool. Return ONE \`\`\`json block (leave unverified months as ""):
{"ai_name":"ChatGPT|Claude|Gemini|Perplexity|Grok|DeepSeek","history_coverage":"FULL_YEAR|RECENT_ONLY","estimated_chats":220,"estimated_questions":2400,"behavior_code":"LOYAL_DAILY|MULTI_TOPIC_HOPPER|LATE_NIGHT_DEEP|PROJECT_SHIPPER|TOUGH_EDITOR|CURIOUS_EXPLORER","style_code":"DIRECT|DEEP_SOCRATIC|ITERATIVE_CRITIC|BRAINSTORMER|VOICE_STREAM|FACT_CHECKER","peak_month_num":null,"first_topic_of_year":"earliest 2026 topic","throwback_memories":["Early 2026","Mid 2026","Late 2026"],"top_phrases":["phrase 1","phrase 2"],"unfinished_project":"open idea","quarterly_eras":[{"q":"Q1","category":"theme","months":{"Jan":"","Feb":"","Mar":""}},{"q":"Q2","category":"theme","months":{"Apr":"","May":"","Jun":""}},{"q":"Q3","category":"theme","months":{"Jul":"","Aug":"","Sep":""}},{"q":"Q4","category":"theme","months":{"Oct":"","Nov":"","Dec":""}}],"categories":[{"name":"Topic (up to 10)","weight":30,"highlights":["5-8 highlights"]}]}`;

export const AI_LAUNCHERS: AILauncher[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    supportsPrefill: true,
    baseUrl: "https://chatgpt.com/",
    buildUrl: (encoded) => `https://chatgpt.com/?prompt=${encoded}`,
  },
  {
    id: "claude",
    name: "Claude",
    supportsPrefill: true,
    baseUrl: "https://claude.ai/new",
    buildUrl: (encoded) => `https://claude.ai/new?q=${encoded}`,
  },
  {
    id: "gemini",
    name: "Gemini",
    supportsPrefill: false,
    baseUrl: "https://gemini.google.com/app",
    buildUrl: () => "https://gemini.google.com/app",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    supportsPrefill: true,
    baseUrl: "https://www.perplexity.ai/search",
    buildUrl: (encoded) => `https://www.perplexity.ai/search?q=${encoded}`,
  },
  {
    id: "grok",
    name: "Grok",
    supportsPrefill: true,
    baseUrl: "https://grok.com/",
    buildUrl: (encoded) => `https://grok.com/?q=${encoded}`,
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    supportsPrefill: false,
    baseUrl: "https://chat.deepseek.com/",
    buildUrl: () => "https://chat.deepseek.com/",
  },
];

export function buildAILaunchUrl(id: AILauncher["id"]): string {
  const launcher = AI_LAUNCHERS.find((l) => l.id === id);
  if (!launcher) return "https://chatgpt.com/";
  if (!launcher.supportsPrefill) return launcher.baseUrl;
  return launcher.buildUrl(encodeURIComponent(AIWRAPPED_URL_PROMPT));
}
