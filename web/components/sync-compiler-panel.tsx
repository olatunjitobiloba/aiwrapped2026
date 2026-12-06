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
      setFormError(parsed.error.issues[0]?.message ?? "Invalid note.");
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
      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleAddCapsule}
          className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-3.5"
        >
          <h3 className="text-base font-semibold tracking-tight text-[#141416]">
            Save a personal AI note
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
            placeholder="e.g., How I like answers written"
            className="w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3.5 py-2 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CapsuleCategory)}
              className="rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416]"
            >
              <option value="persona">My style</option>
              <option value="project">My project</option>
              <option value="rules">Rules</option>
              <option value="workflow">Workflow</option>
              <option value="memory">General note</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416]"
            >
              <option value="5">P5 (Most important)</option>
              <option value="4">P4 (High)</option>
              <option value="3">P3 (Normal)</option>
              <option value="2">P2 (Low)</option>
              <option value="1">P1 (Optional)</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What should your AIs know about you or your work?"
            className="w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3.5 py-2 text-sm text-[#141416] placeholder-[#9A9AA2] focus:border-[#E25436] focus:outline-none"
          />
          <motion.button
            type="submit"
            disabled={busy}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141416] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2a2a2e] disabled:opacity-60 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Save note
          </motion.button>
        </form>

        <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
          {capsules.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6A6A6F]">
              No notes saved yet. Add your style or project details above.
            </div>
          ) : (
            capsules.map((cap) => (
              <div key={cap.id} className="py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#141416]">{cap.title}</span>
                    <span className="font-mono text-[10px] uppercase text-[#E25436]">
                      {cap.category} · P{cap.priority}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCapsule(cap.id)}
                    className="text-[#6A6A6F] hover:text-rose-600 transition-colors"
                    aria-label={`Delete ${cap.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#6A6A6F] whitespace-pre-wrap leading-relaxed">
                  {cap.content}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[#141416]">
                Ready-to-paste summary
              </h3>
              <p className="text-xs text-[#6A6A6F]">
                Format your saved notes for any AI account you use.
              </p>
            </div>
            <motion.button
              type="button"
              disabled={compiling}
              whileTap={{ scale: 0.98 }}
              transition={springSnappy}
              onClick={() => onCompile(targetProvider, targetTier, includeAgentFiles)}
              className="inline-flex items-center gap-2 rounded-full bg-[#E25436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf482c] disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${compiling ? "animate-spin" : ""}`} />
              Build summary
            </motion.button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#6A6A6F]">Target AI</label>
              <select
                value={targetProvider}
                onChange={(e) => setTargetProvider(e.target.value as ProviderId)}
                className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416]"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6A6A6F]">Account plan</label>
              <select
                value={targetTier}
                onChange={(e) => setTargetTier(e.target.value as TierType)}
                className="mt-1.5 w-full rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] px-3 py-2 text-sm text-[#141416]"
              >
                <option value="free">Free (Short)</option>
                <option value="paid">Paid / Pro (Full)</option>
                <option value="team">Team / Enterprise</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141416] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAgentFiles}
                  onChange={(e) => setIncludeAgentFiles(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D5CFC4] accent-[#E25436]"
                />
                Include coding files
              </label>
            </div>
          </div>

          {compiled && (
            <div className="space-y-5 border-t border-[#EFECE6] pt-5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-700">
                  Fit {Math.round(compiled.fit_score * 100)}%
                </span>
                <span className="rounded-md bg-[#F7F4EE] px-2.5 py-1 text-[#141416]">
                  {compiled.estimated_tokens} / {compiled.budget_tokens.toLocaleString()} tokens
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#6A6A6F]">
                    Copyable summary
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("handoff", compiled.handoff_prompt)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#E25436] hover:text-[#cf482c]"
                  >
                    {copiedKey === "handoff" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === "handoff" ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl border border-[#E6E2DA] bg-[#FBF8F3] p-4 font-mono text-xs text-[#141416] whitespace-pre-wrap">
                  {compiled.handoff_prompt}
                </pre>
              </div>

              {agentKeys.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex flex-wrap gap-1 rounded-full border border-[#E6E2DA] bg-[#F7F4EE] p-1">
                      {agentKeys.map((fileKey) => {
                        const active = activeAgentTab === fileKey;
                        return (
                          <button
                            key={fileKey}
                            type="button"
                            onClick={() => setActiveAgentTab(fileKey)}
                            className={`relative z-10 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                              active ? "text-white" : "text-[#6A6A6F] hover:text-[#141416]"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="agent-file-pill"
                                transition={springFluid}
                                className="absolute inset-0 -z-10 rounded-full bg-[#141416]"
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
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E25436] hover:text-[#cf482c]"
                    >
                      {copiedKey === activeAgentTab ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === activeAgentTab ? "Copied file" : "Copy file"}
                    </button>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-xl border border-[#E6E2DA] bg-[#141416] p-4 font-mono text-xs text-emerald-200 whitespace-pre-wrap">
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
