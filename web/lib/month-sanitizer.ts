export const MISSING_MONTH_TOPIC_RE =
  /\b(outside(\s+of)?(\s+my)?\s+(memory|context)|memory\s+(window|cutoff|limit)|context\s+window|not\s+in\s+(my\s+)?memory|cannot\s+(see|access|recall)|no\s+(chats|record|data|history)|light\s+chats|quiet\s+month|not\s+visible)\b/i;

export function isMissingMonthTopic(val: unknown): boolean {
  if (typeof val !== "string") return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return MISSING_MONTH_TOPIC_RE.test(trimmed);
}

/**
 * Recursively strips any memory-horizon error strings from parsed objects/arrays
 * so no leaked phrase can survive in any field (focus, highlight, first_seen_label, etc.).
 */
export function sanitizeMemoryTree<T>(input: T): T {
  if (typeof input === "string") {
    return (isMissingMonthTopic(input) ? "" : input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input
      .map((item) => sanitizeMemoryTree(item))
      .filter((item) => {
        if (typeof item === "string") return item.trim().length > 0;
        if (item && typeof item === "object" && "topic" in item) {
          return String((item as { topic?: unknown }).topic || "").trim().length > 0;
        }
        return true;
      }) as unknown as T;
  }
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = sanitizeMemoryTree(v);
    }
    return out as T;
  }
  return input;
}
