chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "RUN_SYNC") {
    return false;
  }

  (async () => {
    try {
      const result = await syncOpenAITabs();
      await chrome.storage.local.set({ lastSyncResult: result });
      sendResponse(result);
    } catch (err) {
      sendResponse({
        ok: false,
        accounts: [],
        insights: {},
        error: err instanceof Error ? err.message : "Could not scan open AI tabs.",
      });
    }
  })();

  return true;
});

async function syncOpenAITabs() {
  const tabs = await chrome.tabs.query({});
  const accounts = [];
  const allTimestamps = [];
  const allTitles = [];
  const seenProviderEmail = new Set();

  for (const tab of tabs) {
    if (!tab.id || !tab.url) continue;
    let hostname = "";
    try {
      hostname = new URL(tab.url).hostname;
    } catch {
      continue;
    }

    let extracted = null;
    if (hostname.includes("chatgpt.com")) {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractChatGPTInTab,
      });
      extracted = res?.result ?? null;
    } else if (hostname.includes("claude.ai")) {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractClaudeInTab,
      });
      extracted = res?.result ?? null;
    } else if (
      hostname.includes("gemini.google.com") ||
      hostname.includes("chat.deepseek.com") ||
      hostname.includes("perplexity.ai")
    ) {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractDomTabSummary,
        args: [hostname],
      });
      extracted = res?.result ?? null;
    }

    if (extracted && extracted.provider) {
      const key = `${extracted.provider}::${extracted.email || "browser"}`;
      if (seenProviderEmail.has(key)) continue;
      seenProviderEmail.add(key);

      accounts.push({
        id: crypto.randomUUID(),
        user_id: "extension",
        provider: extracted.provider,
        surface: "chat",
        tier: extracted.tier || "free",
        paid_months: extracted.tier === "paid" ? 12 : 0,
        verified_source: "extension",
        email_address: extracted.email || undefined,
        monthly_activity: extracted.monthlyActivity,
        account_label: `${extracted.displayName} (${extracted.email || "Logged-in tab"})`,
        sessions_count: extracted.sessionsCount,
        prompts_count: extracted.promptsCount,
        tokens_estimated: extracted.promptsCount * 420,
        context_budget_tokens: extracted.tier === "paid" ? 64000 : 6000,
        sync_enabled: true,
        last_synced_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      });

      if (Array.isArray(extracted.timestamps)) {
        for (const ts of extracted.timestamps) {
          allTimestamps.push(ts);
        }
      }
      if (Array.isArray(extracted.titles)) {
        for (const title of extracted.titles) {
          allTitles.push(title);
        }
      }
    }
  }

  const insights = buildInsightsFromTimestamps(allTimestamps, allTitles);
  return {
    ok: true,
    accounts,
    insights,
    scannedTabsCount: accounts.length,
  };
}

function buildInsightsFromTimestamps(timestamps, titles) {
  const hourCounts = new Array(24).fill(0);
  const dayCounts = new Array(7).fill(0);
  const monthlyActivity = new Array(12).fill(0);
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  let latestNightMinutes = -1;
  let latestBedtime = "";

  for (const raw of timestamps) {
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) continue;
    const hr = dt.getHours();
    const min = dt.getMinutes();
    hourCounts[hr] += 1;
    dayCounts[dt.getDay()] += 1;
    monthlyActivity[dt.getMonth()] += 1;

    if (hr >= 22 || hr <= 4) {
      const shifted = hr <= 4 ? (hr + 24) * 60 + min : hr * 60 + min;
      if (shifted > latestNightMinutes) {
        latestNightMinutes = shifted;
        const h12 = hr % 12 === 0 ? 12 : hr % 12;
        const ampm = hr >= 12 ? "PM" : "AM";
        latestBedtime = `${String(h12).padStart(2, "0")}:${String(min).padStart(2, "0")} ${ampm}`;
      }
    }
  }

  let peakHour = 21;
  let peakVal = -1;
  for (let h = 0; h < 24; h++) {
    if (hourCounts[h] > peakVal) {
      peakVal = hourCounts[h];
      peakHour = h;
    }
  }
  const h12 = peakHour % 12 === 0 ? 12 : peakHour % 12;
  const ampm = peakHour >= 12 ? "PM" : "AM";
  const goldenHour = peakVal > 0 ? `${h12}:00 ${ampm}` : undefined;

  let favDayIdx = 4;
  let favDayVal = -1;
  for (let d = 0; d < 7; d++) {
    if (dayCounts[d] > favDayVal) {
      favDayVal = dayCounts[d];
      favDayIdx = d;
    }
  }

  return {
    golden_hour: goldenHour,
    favorite_day: favDayVal > 0 ? dayNames[favDayIdx] : undefined,
    latest_bedtime: latestBedtime || undefined,
    monthly_activity: timestamps.length > 0 ? monthlyActivity : undefined,
    discography: titles.slice(0, 4),
  };
}

async function extractChatGPTInTab() {
  try {
    const [meRes, acctRes] = await Promise.all([
      fetch("/backend-api/me", { credentials: "include" }),
      fetch("/backend-api/accounts/check/v4-2023-04-27", { credentials: "include" }),
    ]);

    const me = meRes.ok ? await meRes.json() : {};
    const acct = acctRes.ok ? await acctRes.json() : {};

    const items = [];
    let total = 0;
    const jan2026Ms = Date.UTC(2026, 0, 1);
    for (let offset = 0; offset < 1000; offset += 100) {
      const convRes = await fetch(
        `/backend-api/conversations?offset=${offset}&limit=100`,
        { credentials: "include" }
      );
      if (!convRes.ok) break;
      const convs = await convRes.json();
      if (offset === 0) total = Number(convs.total || 0);
      const batch = Array.isArray(convs.items) ? convs.items : [];
      if (batch.length === 0) break;
      items.push(...batch);
      const last = batch[batch.length - 1];
      const lastTs = last?.create_time ? Number(last.create_time) * 1000 : 0;
      if (batch.length < 100 || (lastTs > 0 && lastTs < jan2026Ms)) break;
    }

    total = Math.max(total, items.length);
    const planText = JSON.stringify(acct).toLowerCase();
    const isPaid =
      planText.includes("chatgptplus") ||
      planText.includes("chatgptpro") ||
      planText.includes("chatgptteam") ||
      planText.includes("has_active_subscription\":true");

    const monthlyActivity = new Array(12).fill(0);
    const timestamps = [];
    const titles = [];
    for (const item of items) {
      if (item.title) titles.push(String(item.title));
      const ts = item.create_time ? Number(item.create_time) * 1000 : Date.parse(item.update_time || "");
      if (Number.isFinite(ts) && ts > 0) {
        const dt = new Date(ts);
        timestamps.push(dt.toISOString());
        monthlyActivity[dt.getMonth()] += 1;
      }
    }

    return {
      provider: "chatgpt",
      displayName: "ChatGPT",
      email: me.email || "",
      tier: isPaid ? "paid" : "free",
      sessionsCount: Math.max(1, total),
      promptsCount: Math.max(12, total * 12),
      monthlyActivity,
      timestamps,
      titles,
    };
  } catch {
    return null;
  }
}

async function extractClaudeInTab() {
  try {
    const orgRes = await fetch("/api/organizations", { credentials: "include" });
    if (!orgRes.ok) return null;
    const orgs = await orgRes.json();
    const org = Array.isArray(orgs) && orgs.length > 0 ? orgs[0] : null;
    if (!org || !org.uuid) return null;

    const convRes = await fetch(
      `/api/organizations/${encodeURIComponent(org.uuid)}/chat_conversations`,
      { credentials: "include" }
    );
    const convs = convRes.ok ? await convRes.json() : [];
    const list = Array.isArray(convs) ? convs : [];

    const orgText = JSON.stringify(org).toLowerCase();
    const isPaid =
      orgText.includes("pro") || orgText.includes("max") || orgText.includes("team");

    const monthlyActivity = new Array(12).fill(0);
    const timestamps = [];
    const titles = [];
    for (const item of list) {
      if (item.name) titles.push(String(item.name));
      const ts = Date.parse(item.created_at || item.updated_at || "");
      if (Number.isFinite(ts) && ts > 0) {
        const dt = new Date(ts);
        timestamps.push(dt.toISOString());
        monthlyActivity[dt.getMonth()] += 1;
      }
    }

    return {
      provider: "claude",
      displayName: "Claude",
      email: org.name || "",
      tier: isPaid ? "paid" : "free",
      sessionsCount: Math.max(1, list.length),
      promptsCount: Math.max(4, list.length * 6),
      monthlyActivity,
      timestamps,
      titles,
    };
  } catch {
    return null;
  }
}

function extractDomTabSummary(hostname) {
  let provider = "gemini";
  let displayName = "Gemini";
  if (hostname.includes("deepseek")) {
    provider = "deepseek";
    displayName = "DeepSeek";
  } else if (hostname.includes("perplexity")) {
    provider = "perplexity";
    displayName = "Perplexity";
  }

  const navLinks = document.querySelectorAll("nav a, aside a, [role='listitem']").length;
  const bodyText = (document.body?.innerText || "").toLowerCase();
  const isPaid =
    bodyText.includes("gemini advanced") ||
    bodyText.includes("perplexity pro") ||
    bodyText.includes("upgrade plan") === false && bodyText.includes("pro");

  const sessions = Math.max(3, Math.min(200, navLinks));
  return {
    provider,
    displayName,
    email: "",
    tier: isPaid ? "paid" : "free",
    sessionsCount: sessions,
    promptsCount: sessions * 5,
    monthlyActivity: undefined,
    timestamps: [],
    titles: [],
  };
}
