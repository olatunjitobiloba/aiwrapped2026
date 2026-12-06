import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ChromaShaderCanvas } from "@/components/chroma-shader-canvas";
import { HeroWrappedStage } from "@/components/hero-wrapped-stage";
import { ProviderDock } from "@/components/provider-dock";

export default function HomePage() {
  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#0A0A0D] text-white">
      {/* Ambient Live WebGL Chroma Shader Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider="default" className="opacity-70" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(10,10,13,0.62)_0%,rgba(10,10,13,0.88)_60%,rgba(10,10,13,0.96)_100%)]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1320px] px-5 py-6 sm:px-10 sm:py-8">
        {/* Story-Matched Dark Glass Top Nav */}
        <header className="flex items-center justify-between border-b border-white/[0.12] pb-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white">
              AIwrapped
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-white/55">
              / 2026
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-white/90 active:scale-[0.98] transition"
            >
              Open AIwrapped
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Asymmetric Split-Stage Hero */}
        <section className="grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-widest text-amber-300 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#E25436]" />
              2026 AI Story · No login needed
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-[-0.03em] leading-[1.04] text-balance text-white">
              One AI Wrapped for every AI you use.
            </h1>

            <p className="max-w-[52ch] text-base leading-relaxed text-white/75">
              Use one AI for learning, another for writing, and another for coding. Tap the AIs you
              use or drop a chat export on your device, and play your{" "}
              <span className="font-semibold text-white">2026 AIwrapped</span> story in 10 seconds.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#E25436] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(226,84,54,0.35)] hover:bg-[#cf482c] active:scale-[0.98] transition"
              >
                Build my AIwrapped
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard?demo=1"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/[0.14] active:scale-[0.98] transition"
              >
                Preview Demo Story
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <HeroWrappedStage />
          </div>
        </section>

        {/* Interactive AI Provider Dock */}
        <ProviderDock />

        {/* Simple 2-Column Overview */}
        <section className="grid gap-10 border-t border-white/[0.12] py-14 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-3 pr-0 lg:pr-8">
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
              Built for everybody
            </p>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-white">
              All your AI chats in one story.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-white/70">
              Tap the AIs you use (free or paid), or drop in your ChatGPT or Claude export right in
              your browser. Nothing is uploaded to a server, and you get a 9:16 story card ready to
              share.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3 border-t border-white/[0.12] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
              Everyday + Dev &amp; Agent
            </p>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-white">
              From everyday chats to coding assistants.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-white/70">
              Whether you only chat with one or two AIs on a free plan or run coding agents every
              day, you get a clean yearly recap you can save as a 9:16 PNG and share with friends.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
