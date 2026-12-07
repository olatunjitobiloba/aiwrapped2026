import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChromaShaderCanvas } from "@/components/chroma-shader-canvas";
import { HeroWrappedStage } from "@/components/hero-wrapped-stage";
import { ProviderDock } from "@/components/provider-dock";

export default function HomePage() {
  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#0D0D0F] text-white">
      {/* Subtle Edge-Hugging Chroma Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider="default" framing="ambient" className="opacity-70" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,13,15,0.45)_0%,rgba(13,13,15,0.88)_100%)]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 py-6 sm:px-10 sm:py-8">
        {/* Clean Monochrome Nav */}
        <header className="flex items-center justify-between border-b border-white/[0.08] pb-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white">
              AIwrapped
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
              / 2026
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 active:scale-[0.98] transition"
          >
            Open AIwrapped
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        {/* Split-Stage Hero */}
        <section className="grid gap-12 py-12 sm:py-16 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
              2026 AIwrapped · Works with Any AI
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-[-0.035em] leading-[1.03] text-balance text-white">
              See your AIwrapped from Any AI.
            </h1>

            <p className="max-w-[48ch] text-base leading-relaxed text-zinc-400">
              Copy one prompt, paste it into ChatGPT, Claude, Gemini, DeepSeek, Grok, Claude Code,
              or Cursor, and paste the reply back. Get your 9:16 story card in seconds with no
              login.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 active:scale-[0.98] transition"
              >
                Create my AIwrapped
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard?demo=1"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/[0.09] active:scale-[0.98] transition"
              >
                Preview Demo Story
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <HeroWrappedStage />
          </div>
        </section>

        {/* Works With Any AI Strip */}
        <ProviderDock />

        {/* Clean 2-Column Overview */}
        <section className="grid gap-10 border-t border-white/[0.08] py-14 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-2.5 pr-0 lg:pr-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
              One prompt, every AI
            </p>
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-white">
              Combine all your AIs into one story.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-zinc-400">
              Paste a reply from one AI or combine replies from ChatGPT, Claude, Gemini, and your
              coding agents together. Everything stays in your browser with zero server storage.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-2.5 border-t border-white/[0.08] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
              Ready to share
            </p>
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-white">
              Built for 9:16 stories.
            </h2>
            <p className="max-w-[52ch] text-sm leading-relaxed text-zinc-400">
              Tap through your 2026 archetype, peak hours, top habits, and projects, then export a
              crisp 1080x1920 PNG card ready for Instagram Stories, WhatsApp, or X.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
