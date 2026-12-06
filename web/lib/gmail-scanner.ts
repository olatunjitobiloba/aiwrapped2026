"use client";

import type { AIAccount, SurfaceType, TierType } from "./types";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleOAuthWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (resp: GoogleTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GoogleTokenClient;
      };
    };
  };
}

export interface GmailScanSummary {
  emailAddress: string;
  discoveredAccounts: AIAccount[];
  totalReceiptsFound: number;
  totalSpendUsd: number;
  monthlyActivity: number[];
}

interface GmailMessageMeta {
  id: string;
  snippet?: string;
  payload?: {
    headers?: Array<{ name?: string; value?: string }>;
  };
}

interface ProviderRule {
  id: string;
  name: string;
  surface: SurfaceType;
  match: RegExp;
}

const PROVIDER_RULES: ProviderRule[] = [
  { id: "chatgpt", name: "ChatGPT", surface: "chat", match: /(openai\.com|chatgpt)/i },
  { id: "claude_code", name: "Claude Code", surface: "coding_agent", match: /claude\s*code/i },
  { id: "claude", name: "Claude", surface: "chat", match: /(anthropic\.com|\bclaude\b)/i },
  { id: "gemini", name: "Gemini", surface: "chat", match: /(gemini\s*advanced|google\s*one\s*ai|gemini\.google)/i },
  { id: "deepseek", name: "DeepSeek", surface: "chat", match: /deepseek/i },
  { id: "perplexity", name: "Perplexity", surface: "chat", match: /perplexity/i },
  { id: "grok", name: "Grok", surface: "chat", match: /(x\.ai|\bgrok\b)/i },
  { id: "cursor", name: "Cursor", surface: "coding_agent", match: /(cursor\.sh|cursor\.com|\bcursor\b)/i },
  { id: "copilot", name: "GitHub Copilot", surface: "coding_agent", match: /github\s*copilot/i },
  { id: "windsurf", name: "Windsurf", surface: "coding_agent", match: /(codeium\.com|windsurf)/i },
  { id: "lovable", name: "Lovable", surface: "coding_agent", match: /lovable\.dev|\blovable\b/i },
  { id: "bolt", name: "Bolt.new", surface: "coding_agent", match: /(bolt\.new|stackblitz)/i },
  { id: "midjourney", name: "Midjourney", surface: "chat", match: /midjourney/i },
  { id: "suno", name: "Suno", surface: "chat", match: /\bsuno\b/i },
  { id: "elevenlabs", name: "ElevenLabs", surface: "chat", match: /elevenlabs/i },
  { id: "mistral", name: "Mistral", surface: "chat", match: /mistral\.ai/i },
  { id: "poe", name: "Poe", surface: "chat", match: /poe\.com|\bpoe\b/i },
  { id: "replit", name: "Replit Agent", surface: "coding_agent", match: /replit\.com/i },
];

const RECEIPT_REGEX =
  /\b(receipt|invoice|payment|charged|subscription renewed|your .* subscription|order confirmation)\b/i;

const GMAIL_QUERY =
  'from:(openai.com OR anthropic.com OR perplexity.ai OR deepseek.com OR x.ai OR grok.com OR cursor.sh OR cursor.com OR codeium.com OR windsurf.ai OR lovable.dev OR bolt.new OR stackblitz.com OR midjourney.com OR suno.com OR elevenlabs.io OR mistral.ai OR poe.com OR replit.com) OR (from:(google.com OR apple.com OR github.com) ("ChatGPT" OR "Claude" OR "Gemini Advanced" OR "Google One AI" OR "Perplexity" OR "GitHub Copilot" OR "Cursor" OR "Grok"))';

let gisLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Gmail scan only runs in the browser."));
  }
  const win = window as GoogleOAuthWindow;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("Could not load Google Sign-In script."));
    };
    document.head.appendChild(script);
  });
  return gisLoadPromise;
}

function requestGmailAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const win = window as GoogleOAuthWindow;
    const oauth2 = win.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error("Google Sign-In failed to initialize."));
      return;
    }

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/gmail.readonly",
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(
              resp.error_description || resp.error || "Google permission was cancelled."
            )
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || "Google popup closed before finishing."));
      },
    });

    client.requestAccessToken({ prompt: "select_account" });
  });
}

function getHeaderValue(msg: GmailMessageMeta, name: string): string {
  const headers = msg.payload?.headers ?? [];
  const found = headers.find((h) => (h.name ?? "").toLowerCase() === name.toLowerCase());
  return found?.value ?? "";
}

function extractDollarAmount(text: string): number {
  const match = text.match(/\$\s?(\d+(?:\.\d{2})?)/);
  if (!match) return 0;
  const val = Number(match[1]);
  return Number.isFinite(val) && val > 0 && val < 5000 ? val : 0;
}

export async function scanGmailForAIAccounts(
  clientId: string
): Promise<GmailScanSummary> {
  await loadGoogleIdentityScript();
  const accessToken = await requestGmailAccessToken(clientId);

  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  const profileRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/profile",
    { headers: authHeaders }
  );
  if (!profileRes.ok) {
    throw new Error("Could not read Gmail profile.");
  }
  const profileJson = (await profileRes.json()) as { emailAddress?: string };
  const emailAddress = profileJson.emailAddress || "your@gmail.com";

  const listUrl = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  listUrl.searchParams.set("maxResults", "100");
  listUrl.searchParams.set("q", GMAIL_QUERY);

  const listRes = await fetch(listUrl.toString(), { headers: authHeaders });
  if (!listRes.ok) {
    throw new Error("Could not search Gmail messages.");
  }
  const listJson = (await listRes.json()) as { messages?: Array<{ id: string }> };

  // Deduplicate message IDs cleanly before batch metadata reads
  const uniqueIds = Array.from(new Set((listJson.messages ?? []).map((m) => m.id)));
  const messages: GmailMessageMeta[] = [];

  const BATCH_SIZE = 15;
  for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (id) => {
        const metaUrl = new URL(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}`
        );
        metaUrl.searchParams.set("format", "metadata");
        metaUrl.searchParams.append("metadataHeaders", "From");
        metaUrl.searchParams.append("metadataHeaders", "Subject");
        metaUrl.searchParams.append("metadataHeaders", "Date");
        const res = await fetch(metaUrl.toString(), { headers: authHeaders });
        if (!res.ok) return null;
        return (await res.json()) as GmailMessageMeta;
      })
    );
    for (const item of results) {
      if (item) messages.push(item);
    }
  }

  interface AggBucket {
    rule: ProviderRule;
    emailCount: number;
    receiptMonths2026: Set<string>;
    receiptCount: number;
    parsedSpendUsd: number;
    earliestMs: number;
    monthlyActivity: number[];
  }

  const buckets = new Map<string, AggBucket>();
  const overallMonthly = new Array<number>(12).fill(0);
  let totalReceiptsFound = 0;

  for (const msg of messages) {
    const from = getHeaderValue(msg, "From");
    const subject = getHeaderValue(msg, "Subject");
    const dateStr = getHeaderValue(msg, "Date");
    const snippet = msg.snippet ?? "";
    const combined = `${from} ${subject} ${snippet}`;

    const matchedRule = PROVIDER_RULES.find((r) => r.match.test(combined));
    if (!matchedRule) continue;

    let bucket = buckets.get(matchedRule.id);
    if (!bucket) {
      bucket = {
        rule: matchedRule,
        emailCount: 0,
        receiptMonths2026: new Set<string>(),
        receiptCount: 0,
        parsedSpendUsd: 0,
        earliestMs: Number.POSITIVE_INFINITY,
        monthlyActivity: new Array<number>(12).fill(0),
      };
      buckets.set(matchedRule.id, bucket);
    }

    bucket.emailCount += 1;

    const parsedDate = dateStr ? new Date(dateStr) : null;
    if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
      const ms = parsedDate.getTime();
      if (ms < bucket.earliestMs) bucket.earliestMs = ms;
      const monthIdx = parsedDate.getMonth();
      if (monthIdx >= 0 && monthIdx < 12) {
        bucket.monthlyActivity[monthIdx] += 1;
        overallMonthly[monthIdx] += 1;
      }
    }

    const isReceipt = RECEIPT_REGEX.test(`${subject} ${snippet}`);
    if (isReceipt) {
      bucket.receiptCount += 1;
      totalReceiptsFound += 1;
      const amount = extractDollarAmount(`${subject} ${snippet}`);
      if (amount > 0) {
        bucket.parsedSpendUsd += amount;
      }
      if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
        const yr = parsedDate.getFullYear();
        const mo = String(parsedDate.getMonth() + 1).padStart(2, "0");
        if (yr === 2026) {
          bucket.receiptMonths2026.add(`${yr}-${mo}`);
        } else {
          bucket.receiptMonths2026.add(`paid-${bucket.receiptCount}`);
        }
      } else {
        bucket.receiptMonths2026.add(`paid-${bucket.receiptCount}`);
      }
    }
  }

  let totalSpendUsd = 0;
  const discoveredAccounts: AIAccount[] = [];

  for (const bucket of buckets.values()) {
    const paidMonths = Math.min(12, bucket.receiptMonths2026.size);
    const tier: TierType = paidMonths > 0 ? "paid" : "free";
    const spendUsd =
      bucket.parsedSpendUsd > 0
        ? Number(bucket.parsedSpendUsd.toFixed(2))
        : paidMonths > 0
        ? paidMonths * 20
        : 0;
    totalSpendUsd += spendUsd;

    const firstSeenIso = Number.isFinite(bucket.earliestMs)
      ? new Date(bucket.earliestMs).toISOString().slice(0, 10)
      : undefined;

    const estSessions = Math.max(6, bucket.emailCount * 6);
    const estPrompts = Math.max(24, bucket.emailCount * 28);

    discoveredAccounts.push({
      id: crypto.randomUUID(),
      user_id: "gmail",
      provider: bucket.rule.id,
      surface: bucket.rule.surface,
      tier,
      paid_months: paidMonths,
      spend_usd: spendUsd,
      verified_source: "gmail",
      first_seen_date: firstSeenIso,
      email_address: emailAddress,
      monthly_activity: bucket.monthlyActivity,
      account_label: `${bucket.rule.name} (${emailAddress})`,
      sessions_count: estSessions,
      prompts_count: estPrompts,
      tokens_estimated: estPrompts * 420,
      context_budget_tokens: tier === "free" ? 6000 : 64000,
      sync_enabled: true,
      last_synced_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
  }

  return {
    emailAddress,
    discoveredAccounts,
    totalReceiptsFound,
    totalSpendUsd: Number(totalSpendUsd.toFixed(2)),
    monthlyActivity: overallMonthly,
  };
}
