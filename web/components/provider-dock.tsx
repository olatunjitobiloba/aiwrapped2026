"use client";

const AI_LOGOS = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M12 3a4.5 4.5 0 0 1 4.1 2.6A4.5 4.5 0 0 1 20 10a4.5 4.5 0 0 1-1.9 3.7A4.5 4.5 0 0 1 16.5 20a4.5 4.5 0 0 1-4.5-1.1A4.5 4.5 0 0 1 7.5 20 4.5 4.5 0 0 1 5.9 13.7 4.5 4.5 0 0 1 4 10a4.5 4.5 0 0 1 3.9-4.4A4.5 4.5 0 0 1 12 3Z" />
        <circle cx="12" cy="11.5" r="2.5" />
      </svg>
    ),
  },
  {
    id: "claude",
    name: "Claude",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
      </svg>
    ),
  },
  {
    id: "gemini",
    name: "Gemini",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10Z" />
      </svg>
    ),
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 13c2-5 7-7 12-5 2.5 1 4 3 4 5-2 3-6 5-10 4-3-.7-5-2-6-4Z" />
        <circle cx="15.5" cy="11.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "grok",
    name: "Grok",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M5 19L19 5M14 5h5v5M7 7a6 6 0 1 0 9.5 7.2" />
      </svg>
    ),
  },
  {
    id: "perplexity",
    name: "Perplexity",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M12 3v18M6 7l6 5 6-5M6 17l6-5 6 5M6 7v10M18 7v10" />
      </svg>
    ),
  },
  {
    id: "cursor",
    name: "Cursor",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 2 21 7v10l-9 5-9-5V7l9-5Z" />
        <path d="M12 22V12m0 0 9-5m-9 5L3 7" />
      </svg>
    ),
  },
  {
    id: "copilot",
    name: "Copilot",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="8" width="18" height="10" rx="5" />
        <path d="M9 13h.01M15 13h.01M8 8V6a4 4 0 0 1 8 0v2" />
      </svg>
    ),
  },
];

export function ProviderDock() {
  return (
    <section className="border-t border-white/[0.08] py-10 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-white">
          Works with any AI you talk to
        </h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
          One prompt · Any AI
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {AI_LOGOS.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#141418]/80 px-3 py-3 text-zinc-200 hover:border-white/20 hover:text-white transition-colors"
          >
            <span className="text-white/90 shrink-0">{item.svg}</span>
            <span className="text-xs font-semibold truncate">{item.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
