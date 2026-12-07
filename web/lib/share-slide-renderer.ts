"use client";

import type { WrappedReportPayload, WrappedSlide } from "./types";

export type StoryThemeId = "auto" | "chroma" | "emerald" | "coral" | "noir";

export const STORY_THEMES: Array<{
  id: StoryThemeId;
  label: string;
  swatch: string;
  gradA: string;
  gradB: string;
  accent: string;
  scrim: string;
}> = [
  {
    id: "auto",
    label: "Auto",
    swatch: "linear-gradient(135deg,#6366F1,#34D399)",
    gradA: "rgba(99, 102, 241, 0.56)",
    gradB: "rgba(16, 185, 129, 0.34)",
    accent: "#A5B4FC",
    scrim: "rgba(10, 10, 12, 0.45)",
  },
  {
    id: "chroma",
    label: "Indigo Aura",
    swatch: "linear-gradient(135deg,#4F46E5,#38BDF8)",
    gradA: "rgba(79, 70, 229, 0.68)",
    gradB: "rgba(56, 189, 248, 0.42)",
    accent: "#818CF8",
    scrim: "rgba(16, 15, 42, 0.48)",
  },
  {
    id: "emerald",
    label: "Neon Mint",
    swatch: "linear-gradient(135deg,#059669,#34D399)",
    gradA: "rgba(5, 150, 105, 0.65)",
    gradB: "rgba(52, 211, 153, 0.38)",
    accent: "#34D399",
    scrim: "rgba(6, 26, 20, 0.46)",
  },
  {
    id: "coral",
    label: "Electric Sunset",
    swatch: "linear-gradient(135deg,#E11D48,#FB7185)",
    gradA: "rgba(225, 29, 72, 0.62)",
    gradB: "rgba(251, 146, 60, 0.36)",
    accent: "#FB7185",
    scrim: "rgba(28, 10, 18, 0.46)",
  },
  {
    id: "noir",
    label: "Midnight Silver",
    swatch: "linear-gradient(135deg,#27272A,#A1A1AA)",
    gradA: "rgba(82, 82, 91, 0.55)",
    gradB: "rgba(39, 39, 42, 0.4)",
    accent: "#E4E4E7",
    scrim: "rgba(8, 8, 10, 0.55)",
  },
];

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight, maxWidth);
  });
  return y + lines.length * lineHeight;
}

/**
 * Renders ONLY the currently active slide (1080x1920 9:16 PNG) with the chosen color theme
 * and clickable website CTA ("aiwrapped2026.vercel.app/dashboard").
 */
export async function renderActiveSlidePngBlob({
  report,
  slide,
  shaderCanvas,
  themeId = "auto",
  activeCardIdx = 0,
  posterTheme = 0,
}: {
  report: WrappedReportPayload;
  slide: WrappedSlide;
  shaderCanvas: HTMLCanvasElement | null;
  themeId?: StoryThemeId;
  activeCardIdx?: number;
  posterTheme?: number;
}): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];

  ctx.fillStyle = themeId === "noir" ? "#0B0B0E" : "#121216";
  ctx.fillRect(0, 0, 1080, 1920);

  if (themeId === "auto" && shaderCanvas && shaderCanvas.width > 0 && shaderCanvas.height > 0) {
    try {
      ctx.drawImage(shaderCanvas, 0, 0, 1080, 1920);
    } catch {
      // Fallback gradient below
    }
  } else {
    const g = ctx.createRadialGradient(260, 360, 40, 540, 820, 960);
    g.addColorStop(0, theme.gradA);
    g.addColorStop(0.55, theme.gradB);
    g.addColorStop(1, "rgba(12, 12, 16, 0.96)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
  }

  const scrim = ctx.createRadialGradient(540, 960, 100, 540, 960, 1100);
  scrim.addColorStop(0, theme.scrim);
  scrim.addColorStop(1, "rgba(8, 8, 11, 0.90)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer card hairline border
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, 968, 1808);

  // Top Header: Slide Label + Brand Badge
  const slideLabel = slide.title.replace(/^\d+\s*·\s*/, "").toUpperCase();
  ctx.textAlign = "left";
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "700 26px monospace";
  ctx.fillText(`AI-WRAPPED 2026  ·  ${slideLabel}`, 104, 150);

  // Centerpiece per slide kind
  const cx = 540;
  ctx.textAlign = "center";

  if (slide.kind === "title_2026") {
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 32px monospace";
    ctx.fillText((slide.setupLine || "YOUR FULL YEAR WITH AI").toUpperCase(), cx, 640);

    const txtGrad = ctx.createLinearGradient(220, 740, 860, 900);
    txtGrad.addColorStop(0, "#A5B4FC");
    txtGrad.addColorStop(0.5, "#4ADE80");
    txtGrad.addColorStop(1, "#FB7185");
    ctx.fillStyle = txtGrad;
    ctx.font = "900 italic 190px sans-serif";
    ctx.fillText("2026", cx, 860);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "300 italic 54px sans-serif";
    ctx.fillText("WRAPPED", cx, 945);

    ctx.fillStyle = theme.accent;
    ctx.font = "600 34px sans-serif";
    ctx.fillText(slide.subtitle, cx, 1060, 840);
    if (slide.detail) {
      ctx.fillStyle = "#E4E4E7";
      ctx.font = "500 28px monospace";
      ctx.fillText(slide.detail, cx, 1120, 840);
    }
  } else if (slide.kind === "global_rank") {
    ctx.fillStyle = "#34D399";
    ctx.font = "700 28px monospace";
    ctx.fillText(report.global_rank?.badge || "GLOBAL AI RANK", cx, 560);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 132px sans-serif";
    ctx.fillText(slide.stat || report.global_rank?.percentile || "Top 2.1%", cx, 750, 860);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 32px sans-serif";
    ctx.fillText("OF AI USERS WORLDWIDE", cx, 825);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(160, 910, 760, 230);
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 24px monospace";
    ctx.fillText("AI MASTERY SCORE", cx, 980);
    ctx.fillStyle = theme.accent;
    ctx.font = "900 64px monospace";
    ctx.fillText(`${report.global_rank?.score ?? 89} / 100`, cx, 1065);
    ctx.fillStyle = "#E4E4E7";
    ctx.font = "500 28px sans-serif";
    ctx.fillText(slide.detail || report.global_rank?.top_category_rank || "", cx, 1210, 840);
  } else if (
    slide.kind === "ranked_list" ||
    slide.kind === "category_spotlight" ||
    slide.kind === "summary_poster" ||
    slide.kind === "all_categories" ||
    slide.kind === "ai_receipt"
  ) {
    ctx.textAlign = "left";
    ctx.fillStyle = theme.accent;
    ctx.font = "600 28px monospace";
    ctx.fillText((slide.setupLine || "2026 HIGHLIGHTS").toUpperCase(), 104, 280, 870);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 66px sans-serif";
    ctx.fillText(slide.stat, 104, 370, 870);

    if (slide.kind === "summary_poster") {
      ctx.fillStyle = "#D4D4D8";
      ctx.font = "500 30px sans-serif";
      ctx.fillText(
        `${report.relationship_status?.title || slide.subtitle}  ·  Theme ${posterTheme + 1}`,
        104,
        435,
        870
      );
    }

    const listRows =
      slide.items && slide.items.length > 0
        ? slide.items.slice(0, 5).map((item, i) => ({
            num: `0${i + 1}`,
            label: item.label,
            right: typeof item.pct === "number" ? `${item.pct}%` : item.meta || "",
          }))
        : (slide.pills ?? []).slice(0, 5).map((pill, i) => ({
            num: `0${i + 1}`,
            label: pill,
            right: "",
          }));

    listRows.forEach((row, idx) => {
      const y = 560 + idx * 145;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(104, y - 68, 872, 112);

      ctx.textAlign = "left";
      ctx.fillStyle = theme.accent;
      ctx.font = "700 34px monospace";
      ctx.fillText(row.num, 136, y);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 36px sans-serif";
      ctx.fillText(row.label, 224, y, 540);

      if (row.right) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#E4E4E7";
        ctx.font = "600 32px monospace";
        ctx.fillText(row.right, 940, y);
      }
    });
  } else if (slide.kind === "trading_cards") {
    const cats = report.life_categories ?? [];
    const targetCat = cats[Math.min(activeCardIdx, Math.max(0, cats.length - 1))];
    const rankNum = targetCat ? activeCardIdx + 1 : 1;
    const cardTitle = targetCat ? targetCat.name : report.top_provider;
    const cardShare = targetCat ? `${targetCat.share_pct}% share` : "100% focus";
    const cardBack = targetCat?.highlights.slice(0, 2).join(" · ") || report.archetype;

    ctx.fillStyle = theme.accent;
    ctx.font = "700 28px monospace";
    ctx.fillText(`TRADING CARD #${rankNum}`, cx, 360);

    // Trading card rectangle
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(180, 440, 720, 820);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 440, 720, 820);

    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 44px monospace";
    ctx.fillText(`#${rankNum}`, 240, 540);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 26px monospace";
    ctx.fillText("TOP 2026 WORLD", 240, 700);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 58px sans-serif";
    const nextY = drawWrappedText(ctx, cardTitle, 240, 780, 600, 70, 2);

    ctx.fillStyle = theme.accent;
    ctx.font = "700 36px monospace";
    ctx.fillText(cardShare, 240, nextY + 55);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 28px sans-serif";
    drawWrappedText(ctx, cardBack, 240, nextY + 135, 600, 40, 2);
  } else if (slide.kind === "seasonal_eras") {
    ctx.textAlign = "left";
    ctx.fillStyle = theme.accent;
    ctx.font = "600 28px monospace";
    ctx.fillText("2026 FOUR SEASONS", 104, 290);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 62px sans-serif";
    ctx.fillText(slide.subtitle || "How your year evolved", 104, 375, 870);

    const names = ["Early 2026", "Spring 2026", "Summer 2026", "Late 2026"];
    (slide.eras ?? []).slice(0, 4).forEach((era, idx) => {
      const y = 510 + idx * 215;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(104, y, 872, 175);
      ctx.fillStyle = theme.accent;
      ctx.font = "700 24px monospace";
      ctx.fillText(`${names[idx]}  ·  ${era.months}`, 140, y + 52);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 36px sans-serif";
      ctx.fillText(era.headline_category, 140, y + 104, 800);
      ctx.fillStyle = "#D4D4D8";
      ctx.font = "500 26px sans-serif";
      ctx.fillText(era.highlight, 140, y + 148, 800);
    });
  } else if (slide.kind === "throwbacks") {
    ctx.textAlign = "center";
    ctx.fillStyle = theme.accent;
    ctx.font = "700 28px monospace";
    ctx.fillText("REWIND · MEMORY CHECK", cx, 320);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText("Remember when...", cx, 415);

    (slide.pills ?? []).slice(0, 3).forEach((mem, idx) => {
      const y = 520 + idx * 255;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fillRect(104, y, 872, 210);
      ctx.textAlign = "left";
      ctx.fillStyle = "#F4F4F5";
      ctx.font = "600 32px sans-serif";
      drawWrappedText(ctx, `"${mem}"`, 144, y + 72, 792, 46, 3);
    });

    if (slide.detail) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#FBBF24";
      ctx.font = "700 30px monospace";
      ctx.fillText(slide.detail, cx, 1340, 860);
    }
  } else {
    // Dedicated Single-Slide Renderer for Globe Pulse, First Chat, Escalating Counter,
    // Category Count, Relationship Status, Thinking Age, Thinking Place, AI Twin, Wrapped Party & Standard
    ctx.textAlign = "center";
    if (slide.setupLine) {
      ctx.fillStyle = "#D4D4D8";
      ctx.font = "600 32px sans-serif";
      drawWrappedText(ctx, slide.setupLine, cx, 580, 820, 42, 2);
    }

    ctx.fillStyle = theme.accent;
    ctx.font = "900 104px sans-serif";
    const statBottom = drawWrappedText(
      ctx,
      slide.counterTarget ? slide.counterTarget.toLocaleString() : slide.stat,
      cx,
      780,
      860,
      116,
      2
    );

    if (slide.counterUnit) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 40px sans-serif";
      ctx.fillText(slide.counterUnit, cx, statBottom + 20);
    }

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "500 36px sans-serif";
    const subBottom = drawWrappedText(
      ctx,
      slide.subtitle,
      cx,
      statBottom + 110,
      820,
      48,
      3
    );

    if (slide.detail) {
      ctx.fillStyle = theme.accent;
      ctx.font = "600 28px monospace";
      ctx.fillText(slide.detail, cx, subBottom + 60, 820);
    }
  }

  // Bottom CTA Bar with AI-Wrapped emblem right beside the clickable URL
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.fillRect(104, 1620, 872, 2);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(104, 1665, 872, 118);

  // Geometric A+W Emblem next to URL
  ctx.fillStyle = "#121216";
  ctx.fillRect(130, 1689, 70, 70);
  ctx.strokeStyle = "#6366F1";
  ctx.lineWidth = 3;
  ctx.strokeRect(130, 1689, 70, 70);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 28px monospace";
  ctx.textAlign = "center";
  ctx.fillText("AW", 165, 1734);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0D0D0F";
  ctx.font = "800 27px monospace";
  ctx.fillText("aiwrapped2026.vercel.app/dashboard", 220, 1718, 520);

  ctx.textAlign = "right";
  ctx.fillStyle = "#4F46E5";
  ctx.font = "800 26px sans-serif";
  ctx.fillText("Try yours ->", 944, 1718);

  ctx.textAlign = "left";
  ctx.fillStyle = "#52525B";
  ctx.font = "600 21px sans-serif";
  ctx.fillText("Tap link to generate your own 2026 AI-Wrapped", 220, 1760, 720);

  return await new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
