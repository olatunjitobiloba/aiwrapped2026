import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroWrappedStage } from "@/components/hero-wrapped-stage";
import { ProviderDock } from "@/components/provider-dock";

export default function HomePage() {
  return (
    <main className="min-h-[100dvh] bg-[#FBF8F3] bg-paper-dots text-[#141416]">
      <div className="mx-auto max-w-[1320px] px-5 py-6 sm:px-10 sm:py-8">
        {/* Clean Light Top Nav */}
        <header className="flex items-center justify-between border-b border-[#E6E2DA] pb-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-[#141416]">
              AIwrapped
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#6A6A6F]">
              / 2026
            </span>
          </Link>

          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="text-xs font-medium text-[#6A6A6F] hover:text-[#141416] transition-colors"
            >
              Sign in with Gmail
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141416] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2a2a2e] active:scale-[0.98] transition"
            >
              Open Wrapped
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Asymmetric Split-Stage Hero */}
        <section className="grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-6 space-y-6">
            <p className="font-mono text-xs uppercase tracking-widest text-[#E25436]">
              Spotify Wrapped for AI · Supports multiple accounts
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.03em] leading-[1.06] text-balance text-[#141416]">
              One AI Wrapped for every AI account you use.
            </h1>

            <p className="max-w-[52ch] text-base leading-relaxed text-[#6A6A6F]">
              Use one AI for learning, another for writing, and another for work or coding. Sign in
              with your Gmail, add your AI accounts, and see all your conversations and your{" "}
              <span className="font-medium text-[#141416]">2026 AI Wrapped</span> in one place.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#E25436] px-6 py-3 text-sm font-semibold text-white hover:bg-[#cf482c] active:scale-[0.98] transition"
              >
                Continue with Gmail
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-[#6A6A6F] hover:text-[#141416] transition-colors"
              >
                Open my Wrapped
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroWrappedStage />
          </div>
        </section>

        {/* 21st.dev-Inspired 8-Tile Interactive AI Provider Dock */}
        <ProviderDock />

        {/* Simple 2-Column Overview */}
        <section className="grid gap-10 border-t border-[#E6E2DA] py-14 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-3 pr-0 lg:pr-8">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#6A6A6F]">
              Built for everybody
            </p>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#141416]">
              All your AI chats in one simple place.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-[#6A6A6F]">
              Sign in with your Gmail, add the AI accounts you use (free or paid), and drop in your
              chat exports. We group your chats by what you use each AI for: learning, work,
              writing, or coding.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3 border-t border-[#E6E2DA] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#6A6A6F]">
              Multiple accounts supported
            </p>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#141416]">
              From everyday chats to coding assistants.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-[#6A6A6F]">
              Whether you only chat with one or two AIs on a free plan or use coding tools every
              day, you get a clean yearly story you can share with friends.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
