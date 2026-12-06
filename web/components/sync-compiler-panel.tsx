"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Plus, RefreshCw, Trash2 } from "lucide-react";
import { springFluid, springSnappy } from "@/lib/motion";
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
  onCompile: (
    targetProvider: ProviderId,
    targetTier: TierType,
    includeAgentFiles: boolean
  ) => Promise<void>;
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
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Memory Capsules */}
      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleAddCapsule}
          className="rounded-2xl border border-white/[0.08] bg-[#121216] p-6 space-y-3.5"
        >
          <h3 className="text-base font-semibold tracking-tight text-white">
            {mode === "everyday" ? "Add memory capsule" : "Add canonical rule"}
          </h3>
          {formError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {formError}
            </div>
          )}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === "everyday" ? "e.g., Writing voice" : "e.g., FastAPI + RLS standard"
            }
            className="w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3.5 py-2 text-sm text-white placeholder-[#5A5A64] focus:border-[#FF5436] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CapsuleCategory)}
              className="rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3 py-2 text-sm text-white"
            >
              <option value="persona">Persona / Tone</option>
              <option value="project">Active project</option>
              <option value="rules">Rules / Guardrails</option>
              <option value="workflow">Workflow</option>
              <option value="memory">General memory</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3 py-2 text-sm text-white"
            >
              <option value="5">P5 (Always keep)</option>
              <option value="4">P4 (High)</option>
              <option value="3">P3 (Normal)</option>
              <option value="2">P2 (Compact first)</option>
              <option value="1">P1 (Optional)</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What should every AI remember about you or this project?"
            className="w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3.5 py-2 text-sm text-white placeholder-[#5A5A64] focus:border-[#FF5436] focus:outline-none"
          />
          <motion.button
            type="submit"
            disabled={busy}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F4F6] px-4 py-2 text-sm font-semibold text-[#0A0A0C] hover:bg-white disabled:opacity-60 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Save capsule
          </motion.button>
        </form>

        <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
          {capsules.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8E8E98]">
              No capsules yet. Add your tone, role, or project rules above.
            </div>
          ) : (
            capsules.map((cap) => (
              <div key={cap.id} className="py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{cap.title}</span>
                    <span className="font-mono text-[10px] uppercase text-[#FF5436]">
                      {cap.category} · P{cap.priority}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCapsule(cap.id)}
                    className="text-[#8E8E98] hover:text-rose-300 transition-colors"
                    aria-label={`Delete ${cap.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#8E8E98] whitespace-pre-wrap leading-relaxed">
                  {cap.content}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Live Sync Compiler */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-white">
                Cross-AI sync compiler
              </h3>
              <p className="text-xs text-[#8E8E98]">
                Compacts cleanly for Claude Free; full fidelity for Paid and coding agents.
              </p>
            </div>
            <motion.button
              type="button"
              disabled={compiling}
              whileTap={{ scale: 0.98 }}
              transition={springSnappy}
              onClick={() => onCompile(targetProvider, targetTier, includeAgentFiles)}
              className="inline-flex items-center gap-2 rounded-full bg-[#FF5436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff664b] disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${compiling ? "animate-spin" : ""}`} />
              Compile sync pack
            </motion.button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#8E8E98]">Target AI</label>
              <select
                value={targetProvider}
                onChange={(e) => setTargetProvider(e.target.value as ProviderId)}
                className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3 py-2 text-sm text-white"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8E8E98]">Account tier</label>
              <select
                value={targetTier}
                onChange={(e) => setTargetTier(e.target.value as TierType)}
                className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3 py-2 text-sm text-white"
              >
                <option value="free">Free (Compact)</option>
                <option value="paid">Paid / Pro (Full)</option>
                <option value="team">Team / Enterprise</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#F4F4F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAgentFiles}
                  onChange={(e) => setIncludeAgentFiles(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#0A0A0C] accent-[#FF5436]"
                />
                Export agent configs
              </label>
            </div>
          </div>

          {compiled && (
            <div className="space-y-5 border-t border-white/[0.08] pt-5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                  Fit {Math.round(compiled.fit_score * 100)}%
                </span>
                <span className="rounded-md bg-white/[0.06] px-2.5 py-1 text-[#F4F4F6]">
                  {compiled.estimated_tokens} / {compiled.budget_tokens.toLocaleString()} tokens
                </span>
                {compiled.compacted_count > 0 && (
                  <span className="rounded-md bg-[#FF5436]/15 px-2.5 py-1 text-[#FF5436]">
                    {compiled.compacted_count} compacted
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]">
                    Portable handoff prompt
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("handoff", compiled.handoff_prompt)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#FF5436] hover:text-[#ff664b]"
                  >
                    {copiedKey === "handoff" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === "handoff" ? "Copied" : "Copy prompt"}
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl border border-white/[0.08] bg-[#0A0A0C] p-4 font-mono text-xs text-[#F4F4F6] whitespace-pre-wrap">
                  {compiled.handoff_prompt}
                </pre>
              </div>

              {agentKeys.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex flex-wrap gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
                      {agentKeys.map((fileKey) => {
                        const active = activeAgentTab === fileKey;
                        return (
                          <button
                            key={fileKey}
                            type="button"
                            onClick={() => setActiveAgentTab(fileKey)}
                            className={`relative z-10 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                              active ? "text-[#0A0A0C]" : "text-[#8E8E98] hover:text-white"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="agent-file-pill"
                                transition={springFluid}
                                className="absolute inset-0 -z-10 rounded-full bg-[#F4F4F6]"
                              />
                            )}
                            {fileKey}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(activeAgentTab, compiled.agent_files[activeAgentTab] ?? "")
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#FF5436] hover:text-[#ff664b]"
                    >
                      {copiedKey === activeAgentTab ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === activeAgentTab ? "Copied file" : "Copy file"}
                    </button>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-xl border border-white/[0.08] bg-[#0A0A0C] p-4 font-mono text-xs text-emerald-200 whitespace-pre-wrap">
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
