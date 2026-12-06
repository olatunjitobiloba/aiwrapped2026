const syncBtn = document.getElementById("syncBtn");
const statusEl = document.getElementById("status");

syncBtn.addEventListener("click", async () => {
  syncBtn.disabled = true;
  statusEl.textContent = "Scanning open AI tabs...";

  try {
    const res = await chrome.runtime.sendMessage({ type: "RUN_SYNC" });
    if (!res || !res.ok) {
      statusEl.textContent = res?.error || "Could not scan tabs.";
      syncBtn.disabled = false;
      return;
    }

    const count = Array.isArray(res.accounts) ? res.accounts.length : 0;
    statusEl.textContent =
      count > 0
        ? `Found ${count} AI tab(s). Opening AIwrapped...`
        : "No logged-in AI tabs found. Open ChatGPT or Claude first.";

    if (count > 0) {
      await chrome.tabs.create({ url: "https://aiwrapped2026.vercel.app/dashboard" });
    }
  } catch (err) {
    statusEl.textContent = err instanceof Error ? err.message : "Sync failed.";
  } finally {
    syncBtn.disabled = false;
  }
});
