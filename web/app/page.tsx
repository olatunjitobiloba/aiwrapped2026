import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroWrappedStage } from "@/components/hero-wrapped-stage";
import { ProviderDock } from "@/components/provider-dock";

export default function HomePage() {
  return (
    <main className="min-h-[100dvh] bg-[#0A0A0C] bg-grain text-[#F4F4F6]">
      <div className="mx-auto max-w-[1320px] px-5 py-6 sm:px-10 sm:py-8">
        {/* Minimal Editorial Top Nav */}
        <header className="flex items-center justify-between border-b border-white/[0.08] pb-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#FF5436]" />
            <span className="text-sm font-semibold tracking-tight text-white">
              SyncWrap
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#8E8E98]">
              / AI Wrapped
            </span>
          </Link>

          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="text-xs font-medium text-[#8E8E98] hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F6] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-white active:scale-[0.98] transition"
            >
              Open workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Asymmetric Split-Stage Hero */}
        <section className="grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-6 space-y-6">
            <p className="font-mono text-xs uppercase tracking-widest text-[#FF5436]">
              Spotify Wrapped for AI · Cross-model memory sync
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-balance text-white">
              Your year in AI,{" "}
              <span className="text-[#8E8E98]">synced across</span>{" "}
              <span className="inline-flex items-center rounded-md border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[0.55em] align-middle text-[#F4F4F6]">
                Claude
              </span>{" "}
              <span className="inline-flex items-center rounded-md border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[0.55em] align-middle text-[#F4F4F6]">
                ChatGPT
              </span>{" "}
              <span className="inline-flex items-center rounded-md border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[0.55em] align-middle text-[#F4F4F6]">
                Gemini
              </span>{" "}
              and{" "}
              <span className="inline-flex items-center rounded-md border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[0.55em] align-middle text-[#F4F4F6]">
                DeepSeek
              </span>
              .
            </h1>

            <p className="max-w-[54ch] text-base leading-relaxed text-[#8E8E98]">
              Built for everyday people switching between{" "}
              <span className="text-[#F4F4F6]">Claude Free</span> and{" "}
              <span className="text-[#F4F4F6]">Claude Paid</span>, and for engineers shipping across{" "}
              <span className="text-[#F4F4F6]">Claude Code</span>,{" "}
              <span className="text-[#F4F4F6]">Codex</span>,{" "}
              <span className="text-[#F4F4F6]">Antigravity</span>, and{" "}
              <span className="text-[#F4F4F6]">Copilot</span>. See your AI Wrapped and carry your
              memory everywhere.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#FF5436] px-6 py-3 text-sm font-semibold text-white hover:bg-[#ff664b] active:scale-[0.98] transition"
              >
                Build your AI Wrapped
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="text-sm font-medium text-[#8E8E98] hover:text-white transition-colors"
              >
                Already have an account?
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroWrappedStage />
          </div>
        </section>

        {/* 21st.dev-Inspired 8-Tile Interactive AI Provider & Agent Dock */}
        <ProviderDock />

        {/* Editorial 2-Column Zig-Zag (Anti-3-Card-Slop) */}
        <section className="grid gap-10 border-t border-white/[0.08] py-14 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-3 pr-0 lg:pr-8">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#8E8E98]">
              For everyday &amp; free-tier users
            </p>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
              Never hit a Claude Free wall without a clean handoff.
            </h2>
            <p className="max-w-[54ch] text-sm leading-relaxed text-[#8E8E98]">
              Store your preferences, project goals, and tone in portable Memory Capsules. When
              targeting a Free account, SyncWrap compacts low-priority details to fit tight message
              windows; on Paid accounts, it expands to full fidelity.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3 border-t border-white/[0.08] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#8E8E98]">
              For developers &amp; agent workflows
            </p>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
              One canonical rulebook compiled to four agent formats.
            </h2>
            <p className="max-w-[54ch] text-sm leading-relaxed text-[#8E8E98]">
              Stop editing four drifting markdown files by hand. Compile your active capsules once
              and export synchronized{" "}
              <code className="font-mono text-xs text-[#F4F4F6]">AGENTS.md</code>,{" "}
              <code className="font-mono text-xs text-[#F4F4F6]">CLAUDE.md</code>,{" "}
              <code className="font-mono text-xs text-[#F4F4F6]">GEMINI.md</code>, and{" "}
              <code className="font-mono text-xs text-[#F4F4F6]">.github/copilot-instructions.md</code>.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
