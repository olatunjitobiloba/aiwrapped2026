(() => {
  document.documentElement.dataset.aiwrappedExtension = "installed";
  window.postMessage(
    { source: "aiwrapped-extension", type: "EXTENSION_READY" },
    window.location.origin
  );

  window.addEventListener("message", async (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== "aiwrapped-web" || data.type !== "SYNC_NOW") {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({ type: "RUN_SYNC" });
      window.postMessage(
        {
          source: "aiwrapped-extension",
          type: "SYNC_COMPLETE",
          payload: response,
        },
        window.location.origin
      );
    } catch (err) {
      window.postMessage(
        {
          source: "aiwrapped-extension",
          type: "SYNC_COMPLETE",
          payload: {
            ok: false,
            error: err instanceof Error ? err.message : "Extension sync failed.",
          },
        },
        window.location.origin
      );
    }
  });
})();
