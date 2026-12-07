export const MISSING_MONTH_TOPIC_RE =
  /outside\s+(of\s+)?(my\s+)?(memory|context)|memory\s+window|context\s+window|not\s+in\s+(my\s+)?memory|cannot\s+(see|access|recall)|no\s+(chats|record|data|history)|light\s+chats|quiet\s+month|not\s+visible/i;

export function isMissingMonthTopic(val: unknown): boolean {
  if (typeof val !== "string") return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return MISSING_MONTH_TOPIC_RE.test(trimmed);
}
