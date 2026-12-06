import Link from "next/link";
import { ArrowRight, Layers, Sparkles, Terminal, Users } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
        <nav className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">SyncWrap</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 transition"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>

        <section className="py-14 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            Spotify Wrapped for AI · Cross-AI Memory & Agent Sync
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl leading-tight">
            One AI Wrapped.{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
              Synced across every AI you use.
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
            Whether you bounce between <strong>Claude Free</strong>, <strong>Claude Paid</strong>,{" "}
            <strong>ChatGPT</strong>, <strong>Gemini</strong>, and <strong>DeepSeek</strong> — or
            ship code with <strong>Claude Code</strong>, <strong>Codex</strong>,{" "}
            <strong>Antigravity</strong>, and <strong>Copilot</strong> — SyncWrap turns your scattered
            AI life into an interactive Wrapped story and keeps your context synced everywhere.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-slate-200 transition"
            >
              Build Your AI Wrapped
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition"
            >
              Create Free Account
            </Link>
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Interactive AI Wrapped</h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Discover your AI Archetype, #1 model, Free vs Paid tier rhythm, hours saved, and
              shareable Wrapped story cards.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Everyday & Free-Tier Smart</h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Built for non-technical users too. Automatically compacts your Memory Capsules for{" "}
              <span className="text-slate-200">Claude Free</span> or expands to full fidelity on{" "}
              <span className="text-slate-200">Claude Paid</span> &amp; Gemini.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
              <Terminal className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Dev &amp; Coding-Agent Sync</h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Compiles one source of truth into <code className="text-indigo-300">CLAUDE.md</code>,{" "}
              <code className="text-indigo-300">AGENTS.md</code>,{" "}
              <code className="text-indigo-300">GEMINI.md</code>, and{" "}
              <code className="text-indigo-300">.github/copilot-instructions.md</code>.
            </p>
          </div>
        </section>

        <footer className="mt-16 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-slate-400" />
            <span>Supports Claude (Free &amp; Paid), ChatGPT, Gemini, DeepSeek, Claude Code, Codex, Antigravity &amp; Copilot</span>
          </div>
          <span>Powered by Next.js 15 · FastAPI · Supabase RLS</span>
        </footer>
      </div>
    </main>
  );
}
