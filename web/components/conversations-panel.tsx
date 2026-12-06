"use client";

import { useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Upload, Search, MessageSquareText, Loader2 } from "lucide-react";
import { PROVIDERS, type ProviderId } from "@/lib/types";
import { springSnappy } from "@/lib/motion";

export interface ImportedConversation {
  provider: string;
  title: string;
  topic: string;
  messages_count: number;
  tokens_estimated: number;
  snippet: string;
}

interface ConversationsPanelProps {
  conversations: ImportedConversation[];
  importing: boolean;
  onImportConversations: (provider: ProviderId, items: Record<string, unknown>[]) => Promise<void>;
}

export function ConversationsPanel({
  conversations,
  importing,
  onImportConversations,
}: ConversationsPanelProps) {
  const [provider, setProvider] = useState<ProviderId>("chatgpt");
  const [search, setSearch] = useState("");
  const [filterTopic, setFilterTopic] = useState("all");
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const items = Array.isArray(json)
        ? json
        : Array.isArray(json?.conversations)
        ? json.conversations
        : null;
      if (!items || items.length === 0) {
        setUploadError("Expected a JSON array of conversations (like ChatGPT or Claude conversations.json).");
        return;
      }
      await onImportConversations(provider, items.slice(0, 200));
    } catch {
      setUploadError("Could not parse file. Upload a valid conversations.json export.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleLoadSample() {
    setUploadError(null);
    const samples: Record<string, unknown>[] =
      provider === "chatgpt"
        ? [
            { title: "Why does attention scale quadratically?", turns: 12, snippet: "Explain how self-attention works and why FlashAttention helps." },
            { title: "Compare Stoic philosophy vs modern CBT", turns: 8, snippet: "Help me learn the core differences in reasoning." },
          ]
        : [
            { name: "Refactor Next.js API route & RLS", chat_messages: [{ sender: "human", text: "Fix this TypeScript API bug and SQL policy" }, { sender: "assistant", text: "Updated." }] },
            { name: "Draft product launch memo", chat_messages: [{ sender: "human", text: "Write a clear launch email for our users" }] },
          ];
    await onImportConversations(provider, samples);
  }

  const topics = Array.from(new Set(conversations.map((c) => c.topic)));
  const filtered = conversations.filter((c) => {
    const matchesTopic = filterTopic === "all" || c.topic === filterTopic;
    const matchesSearch =
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.snippet.toLowerCase().includes(search.toLowerCase());
    return matchesTopic && matchesSearch;
  });

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4 h-fit">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#141416]">
            Import AI conversations
          </h3>
          <p className="mt-1 text-xs text-[#6A6A6F] leading-relaxed">
            Drop your <code className="font-mono text-[#141416]">conversations.json</code> export
            from ChatGPT, Claude (Free or Paid), Gemini Takeout, or DeepSeek to see all your
            chats in one place.
          </p>
        </div>

        {uploadError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {uploadError}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#6A6A6F]">Source AI</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as ProviderId)}
            className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416]"
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#D5CFC4] bg-[#FBF8F3] p-6 text-center cursor-pointer hover:border-[#E25436] transition-colors">
          {importing ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#E25436]" />
          ) : (
            <Upload className="h-5 w-5 text-[#E25436]" />
          )}
          <span className="text-xs font-semibold text-[#141416]">
            {importing ? "Parsing conversations..." : "Choose conversations.json"}
          </span>
          <span className="font-mono text-[11px] text-[#6A6A6F]">
            Up to 200 threads per batch
          </span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            disabled={importing}
            className="hidden"
          />
        </label>

        <motion.button
          type="button"
          onClick={handleLoadSample}
          disabled={importing}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="w-full rounded-full border border-[#E6E2DA] bg-[#F7F4EE] px-4 py-2 text-xs font-semibold text-[#141416] hover:bg-[#EFECE6] transition-colors"
        >
          Try with sample {PROVIDERS.find((p) => p.id === provider)?.name} threads
        </motion.button>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-[#6A6A6F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search across ChatGPT, Claude, Gemini..."
              className="w-full rounded-full border border-[#E6E2DA] bg-white pl-9 pr-4 py-2 text-xs text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
            />
          </div>
          <select
            value={filterTopic}
            onChange={(e) => setFilterTopic(e.target.value)}
            className="rounded-full border border-[#E6E2DA] bg-white px-3.5 py-2 text-xs text-[#141416]"
          >
            <option value="all">All purposes</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <MessageSquareText className="h-6 w-6 text-[#6A6A6F] mx-auto" />
              <p className="mt-3 text-sm font-semibold text-[#141416]">
                No conversations imported yet
              </p>
              <p className="mt-1 text-xs text-[#6A6A6F]">
                Upload an export file or load sample threads to see all your AI chats in one feed.
              </p>
            </div>
          ) : (
            filtered.map((conv, idx) => (
              <div key={`${conv.provider}-${idx}`} className="py-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#141416]">{conv.title}</span>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase">
                    <span className="rounded bg-[#EFECE6] px-2 py-0.5 text-[#141416]">
                      {conv.provider}
                    </span>
                    <span className="rounded bg-[#E25436]/12 px-2 py-0.5 text-[#E25436]">
                      {conv.topic}
                    </span>
                  </div>
                </div>
                {conv.snippet && (
                  <p className="text-xs text-[#6A6A6F] line-clamp-2 leading-relaxed">
                    {conv.snippet}
                  </p>
                )}
                <p className="font-mono text-[11px] tabular-nums text-[#8A8A92]">
                  {conv.messages_count} messages · ~{conv.tokens_estimated.toLocaleString()} tokens
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
