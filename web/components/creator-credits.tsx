"use client";

import { ExternalLink, Code2, Film, Github } from "lucide-react";

const LINKS = [
  {
    label: "See Tech Portfolio Website",
    shortLabel: "Tech Portfolio",
    href: "https://olatunjitobiloba.vercel.app",
    icon: Code2,
  },
  {
    label: "See Motion Graphics Portfolio Website",
    shortLabel: "Motion Portfolio",
    href: "https://tobimotion.vercel.app",
    icon: Film,
  },
  {
    label: "See GitHub Repo of AI-Wrapped",
    shortLabel: "GitHub Repo",
    href: "https://github.com/olatunjitobiloba/aiwrapped2026",
    icon: Github,
  },
];

export function CreatorCredits({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div
        className="mt-2 border-t border-white/15 pt-2.5 text-center space-y-1.5"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <p className="font-mono text-[10px] tracking-wide text-zinc-300">
          Made by <span className="font-bold text-white">Oluwatobiloba Olatunji</span>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-white hover:text-[#0D0D0F] transition-colors"
              >
                <Icon className="h-2.5 w-2.5 shrink-0" />
                <span>{item.shortLabel}</span>
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <footer className="rounded-[24px] border border-white/[0.11] bg-[#141418]/92 backdrop-blur-xl p-6 text-center space-y-4">
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Credits &amp; Open Source
        </p>
        <p className="text-base font-bold tracking-tight text-white">
          Made by Oluwatobiloba Olatunji
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white hover:bg-white hover:text-[#0D0D0F] transition-colors"
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
              <ExternalLink className="h-3 w-3 opacity-60 shrink-0" />
            </a>
          );
        })}
      </div>
    </footer>
  );
}
