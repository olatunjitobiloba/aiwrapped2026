import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CreatorCredits } from "@/components/creator-credits";
import { ChromaShaderCanvas } from "@/components/chroma-shader-canvas";
import { HeroWrappedStage } from "@/components/hero-wrapped-stage";
import { IntroSplash } from "@/components/intro-splash";
import { ProviderDock } from "@/components/provider-dock";

export default function HomePage() {
  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-[#0D0D0F] text-white">
      <IntroSplash />

      {/* Subtle Edge-Hugging Chroma Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider="default" framing="ambient" className="opacity-70" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,13,15,0.45)_0%,rgba(13,13,15,0.88)_100%)]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 py-6 sm:px-10 sm:py-8 space-y-6">
        {/* Clean Monochrome Nav */}
        <header className="flex items-center justify-between border-b border-white/[0.08] pb-5">
          <Link href="/" className="flex items-center">
            <BrandLogo />
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-zinc-200 active:scale-[0.98] transition"
          >
            Open AI-Wrapped
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        {/* Split-Stage Hero */}
        <section className="grid gap-10 py-8 sm:py-12 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
              2026 AI-Wrapped · Works with Any AI
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-[-0.035em] leading-[1.03] text-balance text-white">
              See your AI-Wrapped from Any AI.
            </h1>

            <p className="max-w-[44ch] text-base leading-relaxed text-zinc-400">
              Copy one prompt, paste it into any AI you use, and paste the reply back to get your
              2026 AI-Wrapped in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 active:scale-[0.98] transition"
              >
                Create my AI-Wrapped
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

        {/* Logo-Only AI Strip */}
        <ProviderDock />

        {/* Credits & Open Source */}
        <CreatorCredits />
      </div>
    </main>
  );
}
