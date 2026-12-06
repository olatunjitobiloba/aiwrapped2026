"use client";

import { useState, type FormEvent } from "react";
import { Check, Copy, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  PROVIDERS,
  capsuleSchema,
  type CapsuleCategory,
  type CompiledSyncPayload,
  type ContextCapsule,
  type ExperienceMode,
  type ProviderId,
  type TierType,
} from "@/lib/types";

interface SyncCompilerPanelProps {
  capsules: ContextCapsule[];
  mode: ExperienceMode;
  compiled: CompiledSyncPayload | null;
  compiling: boolean;
  onCreateCapsule: (input: {
    title: string;
    category: CapsuleCategory;
    priority: number;
    content: string;
  }) => Promise<void>;
  onDeleteCapsule: (id: string) => Promise<void>;
  onCompile: (targetProvider: ProviderId, targetTier: TierType, includeAgentFiles: boolean) => Promise<void>;
  busy: boolean;
}

export function SyncCompilerPanel({
  capsules,
  mode,
  compiled,
  compiling,
  onCreateCapsule,
  onDeleteCapsule,
  onCompile,
  busy,
}: SyncCompilerPanelProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CapsuleCategory>("persona");
  const [priority, setPriority] = useState("5");
  const [content, setContent] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [targetProvider, setTargetProvider] = useState<ProviderId>(
    mode === "technical" ? "claude_code" : "claude"
  );
  const [targetTier, setTargetTier] = useState<TierType>("free");
  const [includeAgentFiles, setIncludeAgentFiles] = useState(mode === "technical");
  const [activeAgentTab, setActiveAgentTab] = useState<string>("AGENTS.md");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleAddCapsule(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = capsuleSchema.safeParse({ title, category, priority, content });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid capsule.");
      return;
    }
    await onCreateCapsule(parsed.data);
    setTitle("");
    setContent("");
  }

  async function copyText(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  const agentKeys = compiled ? Object.keys(compiled.agent_files) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Memory Capsules */}
      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleAddCapsule}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5"
        >
          <h3 className="text-base font-bold text-slate-900">
            {mode === "everyday" ? "Add Memory Capsule" : "Add Canonical Rule / Context"}
          </h3>
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={mode === "everyday" ? "e.g., My Writing Style" : "e.g., FastAPI + RLS Standard"}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CapsuleCategory)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="persona">Persona / Tone</option>
              <option value="project">Active Project</option>
              <option value="rules">Rules / Guardrails</option>
              <option value="workflow">Workflow</option>
              <option value="memory">General Memory</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="5">Priority 5 (Always Keep)</option>
              <option value="4">Priority 4 (High)</option>
              <option value="3">Priority 3 (Normal)</option>
              <option value="2">Priority 2 (Compact First)</option>
              <option value="1">Priority 1 (Optional)</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What should every AI remember about you or this project?"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition"
          >
            <Plus className="h-4 w-4" />
            Save Capsule
          </button>
        </form>

        <div className="space-y-2.5">
          {capsules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No memory capsules yet. Add your role, tone, or project rules above.
            </div>
          ) : (
            capsules.map((cap) => (
              <div
                key={cap.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{cap.title}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {cap.category} · P{cap.priority}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCapsule(cap.id)}
                    className="text-slate-400 hover:text-rose-600 transition"
                    aria-label={`Delete ${cap.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 whitespace-pre-wrap">{cap.content}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Live Sync Compiler */}
      <div className="lg:col-span-7 space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Cross-AI Sync Compiler</h3>
              <p className="text-xs text-slate-500">
                Compile your capsules for any AI &amp; tier — compacts cleanly for Claude Free, full
                fidelity for Paid.
              </p>
            </div>
            <button
              type="button"
              disabled={compiling}
              onClick={() => onCompile(targetProvider, targetTier, includeAgentFiles)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 transition"
            >
              <RefreshCw className={`h-4 w-4 ${compiling ? "animate-spin" : ""}`} />
              Compile Sync Pack
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Target AI</label>
              <select
                value={targetProvider}
                onChange={(e) => setTargetProvider(e.target.value as ProviderId)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Account Tier</label>
              <select
                value={targetTier}
                onChange={(e) => setTargetTier(e.target.value as TierType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="free">Free (Compact)</option>
                <option value="paid">Paid / Pro (Full)</option>
                <option value="team">Team / Enterprise</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAgentFiles}
                  onChange={(e) => setIncludeAgentFiles(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Generate Agent Configs
              </label>
            </div>
          </div>

          {compiled && (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-800">
                  Fit Score: {Math.round(compiled.fit_score * 100)}%
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-slate-700">
                  {compiled.estimated_tokens} / {compiled.budget_tokens.toLocaleString()} tokens
                </span>
                {compiled.compacted_count > 0 && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800">
                    {compiled.compacted_count} compacted for tier budget
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Portable Handoff Prompt
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("handoff", compiled.handoff_prompt)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    {copiedKey === "handoff" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === "handoff" ? "Copied" : "Copy Prompt"}
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs text-slate-100 whitespace-pre-wrap font-mono">
                  {compiled.handoff_prompt}
                </pre>
              </div>

              {agentKeys.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {agentKeys.map((fileKey) => (
                        <button
                          key={fileKey}
                          type="button"
                          onClick={() => setActiveAgentTab(fileKey)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-mono font-semibold transition ${
                            activeAgentTab === fileKey
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {fileKey}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          activeAgentTab,
                          compiled.agent_files[activeAgentTab] ?? ""
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      {copiedKey === activeAgentTab ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === activeAgentTab ? "Copied File" : "Copy File"}
                    </button>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs text-emerald-200 whitespace-pre-wrap font-mono">
                    {compiled.agent_files[activeAgentTab] ?? ""}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
