"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { springFluid } from "@/lib/motion";
import type { LifeCategoryShowcase, SeasonalEra } from "@/lib/types";

interface CategoryVaultProps {
  categories: LifeCategoryShowcase[];
  seasonalEras?: SeasonalEra[];
}

export function CategoryVault({ categories, seasonalEras = [] }: CategoryVaultProps) {
  const [selectedId, setSelectedId] = useState<string>("all");

  if (!categories || categories.length === 0) return null;

  const totalHighlights = categories.reduce((sum, c) => sum + c.highlights.length, 0);
  const visibleCategories =
    selectedId === "all"
      ? categories
      : categories.filter((c) => c.id === selectedId);

  return (
    <section className="space-y-6 border-t border-white/[0.08] pt-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
            Full-Year Showcase · {categories.length} Categories · {totalHighlights} Highlights
          </p>
          <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-white">
            Every area of life you explored in 2026
          </h3>
        </div>
      </div>

      {/* Category Filter Pills (Emil Kowalski layoutId sliding pill) */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedId("all")}
          className={`relative rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            selectedId === "all"
              ? "border-transparent text-[#0D0D0F]"
              : "border-white/[0.10] bg-white/[0.04] text-zinc-300 hover:text-white"
          }`}
        >
          {selectedId === "all" && (
            <motion.span
              layoutId="category-vault-pill"
              transition={springFluid}
              className="absolute inset-0 -z-10 rounded-full bg-white"
            />
          )}
          All ({categories.length})
        </button>

        {categories.map((cat) => {
          const active = selectedId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedId(cat.id)}
              className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-transparent text-[#0D0D0F] font-semibold"
                  : "border-white/[0.10] bg-white/[0.04] text-zinc-300 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="category-vault-pill"
                  transition={springFluid}
                  className="absolute inset-0 -z-10 rounded-full bg-white"
                />
              )}
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: cat.accent }}
              />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Single-Layer Impeccable Cards Showing All 7-10 Highlights per Category */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleCategories.map((cat, idx) => {
          const rank = categories.findIndex((c) => c.id === cat.id) + 1;
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springFluid, delay: Math.min(idx * 0.04, 0.25) }}
              className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.accent }}
                    />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      #{rank} Category · {cat.highlights.length} Highlights
                    </span>
                  </div>
                  <h4 className="text-base font-bold tracking-tight text-white truncate">
                    {cat.name}
                  </h4>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-white shrink-0">
                  {cat.share_pct}%
                </span>
              </div>

              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(8, cat.share_pct)}%`,
                    backgroundColor: cat.accent,
                  }}
                />
              </div>

              <ol className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {cat.highlights.map((highlight, hIdx) => (
                  <li
                    key={`${cat.id}-${hIdx}`}
                    className="flex items-start gap-2.5 py-2 text-xs text-zinc-200"
                  >
                    <span className="font-mono text-[10px] text-zinc-500 w-4 shrink-0 pt-0.5">
                      {String(hIdx + 1).padStart(2, "0")}
                    </span>
                    <span className="leading-snug break-words">{highlight}</span>
                  </li>
                ))}
              </ol>
            </motion.div>
          );
        })}
      </div>

      {/* 4-Season Year Arc Strip */}
      {seasonalEras.length === 4 && (
        <div className="rounded-[24px] border border-white/[0.08] bg-[#161618]/85 backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">Your 2026 in 4 Seasons</h4>
            <span className="font-mono text-[11px] text-zinc-500">January to December 2026</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {seasonalEras.map((era) => {
              const seasonLabel =
                era.quarter === "Q1"
                  ? "Early 2026 · January to March"
                  : era.quarter === "Q2"
                  ? "Spring 2026 · April to June"
                  : era.quarter === "Q3"
                  ? "Summer 2026 · July to September"
                  : "Late 2026 · October to December";
              return (
                <div
                  key={era.quarter}
                  className="border-t border-white/[0.08] pt-3 space-y-1"
                >
                  <p className="font-mono text-[11px] text-indigo-300">
                    {seasonLabel}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">
                    {era.headline_category}
                  </p>
                  <p className="text-xs text-zinc-400 line-clamp-2">{era.highlight}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
