"use client";

import { GIFEncoder, applyPalette, quantize } from "gifenc";
import type { WrappedReportPayload, WrappedSlide } from "./types";

export type StoryThemeId = "auto" | "chroma" | "emerald" | "coral" | "noir";

export const STORY_THEMES: Array<{
  id: StoryThemeId;
  label: string;
  swatch: string;
  gradA: string;
  gradB: string;
  waveC: string;
  accent: string;
}> = [
  {
    id: "auto",
    label: "Auto",
    swatch: "linear-gradient(135deg,#6366F1,#34D399)",
    gradA: "rgba(99, 102, 241, 0.85)",
    gradB: "rgba(52, 211, 153, 0.78)",
    waveC: "rgba(251, 113, 133, 0.58)",
    accent: "#A5B4FC",
  },
  {
    id: "chroma",
    label: "Indigo Aura",
    swatch: "linear-gradient(135deg,#4F46E5,#38BDF8)",
    gradA: "rgba(79, 70, 229, 0.90)",
    gradB: "rgba(56, 189, 248, 0.82)",
    waveC: "rgba(165, 180, 252, 0.65)",
    accent: "#818CF8",
  },
  {
    id: "emerald",
    label: "Neon Mint",
    swatch: "linear-gradient(135deg,#059669,#34D399)",
    gradA: "rgba(16, 185, 129, 0.88)",
    gradB: "rgba(56, 189, 248, 0.72)",
    waveC: "rgba(110, 231, 183, 0.60)",
    accent: "#34D399",
  },
  {
    id: "coral",
    label: "Electric Sunset",
    swatch: "linear-gradient(135deg,#E11D48,#FB7185)",
    gradA: "rgba(244, 63, 94, 0.88)",
    gradB: "rgba(251, 146, 60, 0.78)",
    waveC: "rgba(192, 132, 252, 0.58)",
    accent: "#FB7185",
  },
  {
    id: "noir",
    label: "Midnight Silver",
    swatch: "linear-gradient(135deg,#52525B,#E4E4E7)",
    gradA: "rgba(161, 161, 170, 0.62)",
    gradB: "rgba(99, 102, 241, 0.45)",
    waveC: "rgba(228, 228, 231, 0.35)",
    accent: "#E4E4E7",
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
 * Draws the vibrant Spotify Wrapped 2026 Chroma Waves, Sonar Rings & Optical Glow directly on the canvas
 * in 1080x1920 coordinate space (scaled cleanly for GIF or Video) so exports ALWAYS look electric.
 */
function paintVibrantBackdrop(
  ctx: CanvasRenderingContext2D,
  themeId: StoryThemeId,
  slideKind: WrappedSlide["kind"],
  tNorm: number,
  shaderCanvas: HTMLCanvasElement | null
) {
  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];
  const tau = tNorm * Math.PI * 2;

  ctx.fillStyle = themeId === "noir" ? "#0D0D11" : "#111116";
  ctx.fillRect(0, 0, 1080, 1920);

  // Layer WebGL shader lightly if non-black frame exists & theme is auto
  if (themeId === "auto" && shaderCanvas && shaderCanvas.width > 0 && shaderCanvas.height > 0) {
    try {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(shaderCanvas, 0, 0, 1080, 1920);
      ctx.globalAlpha = 1;
    } catch {
      // Procedural plasma layers below always guarantee full color vibrancy
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  // Top undulating Colorama crest
  const topX = 540 + Math.sin(tau) * 190;
  const topY = 160 + Math.cos(tau) * 90;
  const gTop = ctx.createRadialGradient(topX, topY, 20, topX, topY + 120, 660);
  gTop.addColorStop(0, theme.gradA);
  gTop.addColorStop(0.45, theme.gradB);
  gTop.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, 1080, 920);

  // Bottom undulating Colorama crest
  const botX = 540 - Math.sin(tau) * 210;
  const botY = 1760 - Math.cos(tau) * 80;
  const gBot = ctx.createRadialGradient(botX, botY, 30, botX, botY - 120, 680);
  gBot.addColorStop(0, theme.gradB);
  gBot.addColorStop(0.45, theme.waveC);
  gBot.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 1000, 1080, 920);

  // Framing-specific AE Effects (Sonar rings / Warp streaks / Edge halo)
  if (
    slideKind === "global_rank" ||
    slideKind === "globe_pulse" ||
    slideKind === "relationship_status" ||
    slideKind === "category_count" ||
    slideKind === "wrapped_party"
  ) {
    for (let r = 0; r < 4; r++) {
      const phase = (tNorm + r * 0.25) % 1;
      const radius = 140 + phase * 580;
      const alpha = (1 - phase) * 0.32;
      ctx.strokeStyle = r % 2 === 0 ? theme.accent : "#34D399";
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(540, 220, radius, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(540, 1700, radius, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (slideKind === "seasonal_eras") {
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    for (let ray = 0; ray < 14; ray++) {
      const ang = (ray / 14) * Math.PI * 2 + tau * 0.25;
      const r1 = 280 + ((tNorm * 320 + ray * 45) % 180);
      const r2 = r1 + 260;
      ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.moveTo(540 + Math.cos(ang) * r1, 960 + Math.sin(ang) * r1 * 1.4);
      ctx.lineTo(540 + Math.cos(ang) * r2, 960 + Math.sin(ang) * r2 * 1.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    // Luminous undulating contour ribbons along edges
    ctx.lineWidth = 10;
    for (let b = 0; b < 3; b++) {
      ctx.globalAlpha = 0.24 - b * 0.05;
      ctx.strokeStyle = b === 0 ? theme.accent : b === 1 ? "#34D399" : "#FB7185";
      ctx.beginPath();
      for (let x = 0; x <= 1080; x += 54) {
        const y = 260 + b * 48 + Math.sin(x * 0.008 + tau + b * 1.4) * 55;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Drifting subtle ambient sparkles
  for (let p = 0; p < 12; p++) {
    const px = ((p * 193 + Math.sin(tau + p) * 65) % 980) + 50;
    const py = ((p * 271 - tNorm * 240 + 1920) % 1680) + 120;
    const pr = 2.5 + (p % 3) * 1.6;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(tau + p);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Gentle CENTER-ONLY contrast cushion so typography pops while keeping edges 100% glowing
  const centerShade = ctx.createRadialGradient(540, 920, 60, 540, 920, 740);
  centerShade.addColorStop(0, "rgba(12, 12, 16, 0.56)");
  centerShade.addColorStop(0.68, "rgba(12, 12, 16, 0.32)");
  centerShade.addColorStop(1, "rgba(12, 12, 16, 0.0)");
  ctx.fillStyle = centerShade;
  ctx.fillRect(0, 0, 1080, 1920);
}

/**
 * Draws a single 1080x1920 frame at normalized loop position tNorm [0..1).
 */
export function drawSlideFrame(
  ctx: CanvasRenderingContext2D,
  {
    report,
    slide,
    shaderCanvas,
    themeId = "auto",
    activeCardIdx = 0,
    posterTheme = 0,
    tNorm = 0.35,
  }: {
    report: WrappedReportPayload;
    slide: WrappedSlide;
    shaderCanvas: HTMLCanvasElement | null;
    themeId?: StoryThemeId;
    activeCardIdx?: number;
    posterTheme?: number;
    tNorm?: number;
  }
) {
  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];
  const tau = tNorm * Math.PI * 2;

  paintVibrantBackdrop(ctx, themeId, slide.kind, tNorm, shaderCanvas);

  // Outer card frame + animated top progress indicator
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, 968, 1808);

  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(104, 88, 872, 6);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(104, 88, Math.round(872 * (0.2 + 0.8 * tNorm)), 6);

  // Top Header
  const slideLabel = slide.title.replace(/^\d+\s*·\s*/, "").toUpperCase();
  ctx.textAlign = "left";
  ctx.fillStyle = "#E4E4E7";
  ctx.font = "700 26px monospace";
  ctx.fillText(`AI-WRAPPED 2026  ·  ${slideLabel}`, 104, 152);

  const cx = 540;
  ctx.textAlign = "center";

  if (slide.kind === "title_2026") {
    ctx.fillStyle = "#E4E4E7";
    ctx.font = "600 32px monospace";
    ctx.fillText((slide.setupLine || "YOU & YOUR AI, ALL YEAR LONG").toUpperCase(), cx, 620);

    const shift = Math.sin(tau) * 140;
    const txtGrad = ctx.createLinearGradient(200 + shift, 720, 880 + shift, 900);
    txtGrad.addColorStop(0, "#A5B4FC");
    txtGrad.addColorStop(0.5, "#4ADE80");
    txtGrad.addColorStop(1, "#FB7185");
    ctx.fillStyle = txtGrad;
    ctx.font = "900 italic 192px sans-serif";
    ctx.fillText("2026", cx, 855);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "300 italic 54px sans-serif";
    ctx.fillText("WRAPPED", cx, 940);

    ctx.fillStyle = theme.accent;
    ctx.font = "600 34px sans-serif";
    ctx.fillText(slide.subtitle, cx, 1055, 840);
    if (slide.detail) {
      ctx.fillStyle = "#F4F4F5";
      ctx.font = "500 28px monospace";
      ctx.fillText(slide.detail, cx, 1115, 840);
    }
  } else if (slide.kind === "global_rank") {
    const pulseScale = 1 + 0.04 * Math.sin(tau);
    ctx.fillStyle = "#34D399";
    ctx.font = "700 28px monospace";
    ctx.fillText(report.global_rank?.badge || "GLOBAL AI RANK", cx, 550);

    ctx.save();
    ctx.translate(cx, 740);
    ctx.scale(pulseScale, pulseScale);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 134px sans-serif";
    ctx.fillText(slide.stat || report.global_rank?.percentile || "Top 2.1%", 0, 0, 860);
    ctx.restore();

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "600 32px sans-serif";
    ctx.fillText("OF AI USERS WORLDWIDE", cx, 825);

    ctx.fillStyle = "rgba(18,18,22,0.72)";
    ctx.fillRect(160, 910, 760, 230);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.strokeRect(160, 910, 760, 230);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 24px monospace";
    ctx.fillText("AI MASTERY SCORE", cx, 980);
    ctx.fillStyle = theme.accent;
    ctx.font = "900 64px monospace";
    ctx.fillText(`${report.global_rank?.score ?? 89} / 100`, cx, 1065);
    ctx.fillStyle = "#F4F4F5";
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
    ctx.font = "700 28px monospace";
    ctx.fillText((slide.setupLine || "2026 HIGHLIGHTS").toUpperCase(), 104, 280, 870);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 66px sans-serif";
    ctx.fillText(slide.stat, 104, 370, 870);

    if (slide.kind === "summary_poster") {
      ctx.fillStyle = "#E4E4E7";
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
      const barReveal = Math.min(1, Math.max(0.2, tNorm * 1.45 - idx * 0.12));

      ctx.fillStyle = "rgba(18, 18, 24, 0.72)";
      ctx.fillRect(104, y - 68, 872, 112);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.strokeRect(104, y - 68, 872, 112);

      // Animated subtle accent highlight bar on bottom of row
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(104, y + 40, Math.round(872 * barReveal), 4);
      ctx.globalAlpha = 1;

      ctx.textAlign = "left";
      ctx.fillStyle = theme.accent;
      ctx.font = "700 34px monospace";
      ctx.fillText(row.num, 136, y);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 35px sans-serif";
      ctx.fillText(row.label, 224, y, 540);

      if (row.right) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#F4F4F5";
        ctx.font = "700 32px monospace";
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

    // Card frame + sweeping holographic light glint
    const cardGrad = ctx.createLinearGradient(180, 440, 900, 1260);
    cardGrad.addColorStop(0, "rgba(49, 46, 129, 0.85)");
    cardGrad.addColorStop(0.5, "rgba(79, 70, 229, 0.65)");
    cardGrad.addColorStop(1, "rgba(16, 185, 129, 0.72)");
    ctx.fillStyle = cardGrad;
    ctx.fillRect(180, 440, 720, 820);

    const glintPos = (tNorm * 1100) % 900;
    const glint = ctx.createLinearGradient(glintPos, 440, glintPos + 220, 1260);
    glint.addColorStop(0, "rgba(255,255,255,0)");
    glint.addColorStop(0.5, "rgba(255,255,255,0.22)");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glint;
    ctx.fillRect(180, 440, 720, 820);

    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 440, 720, 820);

    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 44px monospace";
    ctx.fillText(`#${rankNum}`, 240, 540);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 26px monospace";
    ctx.fillText("OUR GREATEST HITS", 240, 700);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 58px sans-serif";
    const nextY = drawWrappedText(ctx, cardTitle, 240, 780, 600, 70, 2);

    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 36px monospace";
    ctx.fillText(cardShare, 240, nextY + 55);

    ctx.fillStyle = "#F4F4F5";
    ctx.font = "500 28px sans-serif";
    drawWrappedText(ctx, cardBack, 240, nextY + 135, 600, 40, 3);
  } else if (slide.kind === "seasonal_eras") {
    ctx.textAlign = "left";
    ctx.fillStyle = theme.accent;
    ctx.font = "700 28px monospace";
    ctx.fillText("2026 FOUR SEASONS", 104, 290);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 62px sans-serif";
    ctx.fillText(slide.subtitle || "How your year evolved", 104, 375, 870);

    const names = ["Early 2026", "Spring 2026", "Summer 2026", "Late 2026"];
    (slide.eras ?? []).slice(0, 4).forEach((era, idx) => {
      const y = 510 + idx * 215;
      ctx.fillStyle = "rgba(18,18,24,0.72)";
      ctx.fillRect(104, y, 872, 175);
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.strokeRect(104, y, 872, 175);
      ctx.fillStyle = theme.accent;
      ctx.font = "700 24px monospace";
      ctx.fillText(`${names[idx]}  ·  ${era.months}`, 140, y + 52);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 36px sans-serif";
      ctx.fillText(era.headline_category, 140, y + 104, 800);
      ctx.fillStyle = "#E4E4E7";
      ctx.font = "500 26px sans-serif";
      ctx.fillText(era.highlight, 140, y + 148, 800);
    });
  } else if (slide.kind === "throwbacks") {
    ctx.textAlign = "center";
    ctx.fillStyle = theme.accent;
    ctx.font = "700 28px monospace";
    ctx.fillText("SNAPCHAT MEMORIES · BESTIE REWIND", cx, 320);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText("Wait, remember THIS?", cx, 415);

    (slide.pills ?? []).slice(0, 3).forEach((mem, idx) => {
      const y = 520 + idx * 255;
      ctx.fillStyle = "rgba(18,18,24,0.74)";
      ctx.fillRect(104, y, 872, 210);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(104, y, 872, 210);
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
    ctx.textAlign = "center";
    if (slide.setupLine) {
      ctx.fillStyle = "#E4E4E7";
      ctx.font = "600 32px sans-serif";
      drawWrappedText(ctx, slide.setupLine, cx, 560, 820, 42, 2);
    }

    // Animated counting readout for escalating_counter
    let displayStat = slide.stat;
    let statColor = theme.accent;
    if (slide.counterTarget) {
      const p = 0.2 + 0.8 * Math.min(1, tNorm * 1.25);
      displayStat = Math.round(slide.counterTarget * p).toLocaleString();
      statColor = p < 0.45 ? "#34D399" : p < 0.72 ? "#A5B4FC" : p < 0.9 ? "#FDE68A" : "#FB7185";
    }

    ctx.fillStyle = statColor;
    ctx.font = "900 106px sans-serif";
    const statBottom = drawWrappedText(ctx, displayStat, cx, 770, 860, 118, 2);

    if (slide.counterUnit) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 40px sans-serif";
      ctx.fillText(slide.counterUnit, cx, statBottom + 24);
    }

    ctx.fillStyle = "#F4F4F5";
    ctx.font = "500 36px sans-serif";
    const subBottom = drawWrappedText(ctx, slide.subtitle, cx, statBottom + 115, 820, 48, 3);

    if (slide.detail) {
      ctx.fillStyle = theme.accent;
      ctx.font = "600 28px monospace";
      ctx.fillText(slide.detail, cx, subBottom + 65, 820);
    }
  }

  // Bottom CTA Bar with AI-Wrapped emblem right beside clickable URL + shimmer sweep
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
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
}

/**
 * Renders the active slide to a crisp static 1080x1920 PNG.
 */
export async function renderActiveSlidePngBlob(opts: {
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

  drawSlideFrame(ctx, { ...opts, tNorm: 0.72 });
  return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

/**
 * Renders a real looping 2.4s animated GIF (450x800, 10fps) via pure-JS gifenc.
 */
export async function renderActiveSlideGifBlob(opts: {
  report: WrappedReportPayload;
  slide: WrappedSlide;
  shaderCanvas: HTMLCanvasElement | null;
  themeId?: StoryThemeId;
  activeCardIdx?: number;
  posterTheme?: number;
}): Promise<Blob | null> {
  const width = 450;
  const height = 800;
  const frames = 22;
  const delayMs = 95;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  const gif = GIFEncoder();

  for (let i = 0; i < frames; i++) {
    ctx.save();
    ctx.setTransform(width / 1080, 0, 0, height / 1920, 0, 0);
    drawSlideFrame(ctx, { ...opts, tNorm: i / frames });
    ctx.restore();

    const imageData = ctx.getImageData(0, 0, width, height);
    const palette = quantize(imageData.data, 128, { format: "rgb565" });
    const index = applyPalette(imageData.data, palette, "rgb565");
    gif.writeFrame(index, width, height, { palette, delay: delayMs, repeat: 0 });

    // Yield periodically so UI spinner never freezes
    if (i % 4 === 3) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "image/gif" });
}

/**
 * Records a smooth 2.6s 720x1280 animated video (.mp4 on Safari/iOS for Instagram Stories, .webm on Chrome).
 */
export async function renderActiveSlideVideoBlob(opts: {
  report: WrappedReportPayload;
  slide: WrappedSlide;
  shaderCanvas: HTMLCanvasElement | null;
  themeId?: StoryThemeId;
  activeCardIdx?: number;
  posterTheme?: number;
}): Promise<{ blob: Blob; ext: "mp4" | "webm"; mime: string } | null> {
  if (typeof MediaRecorder === "undefined") return null;

  const candidates = [
    { mime: "video/mp4;codecs=avc1", ext: "mp4" as const },
    { mime: "video/mp4", ext: "mp4" as const },
    { mime: "video/webm;codecs=vp9", ext: "webm" as const },
    { mime: "video/webm", ext: "webm" as const },
  ];
  const picked = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime));
  if (!picked) return null;

  const width = 720;
  const height = 1280;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof canvas.captureStream !== "function") return null;

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, {
    mimeType: picked.mime,
    videoBitsPerSecond: 2_800_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return await new Promise((resolve) => {
    recorder.onstop = () => {
      if (chunks.length === 0) {
        resolve(null);
        return;
      }
      resolve({
        blob: new Blob(chunks, { type: picked.mime }),
        ext: picked.ext,
        mime: picked.mime,
      });
    };

    const durationMs = 2600;
    const start = performance.now();
    recorder.start(120);

    function step(now: number) {
      const elapsed = now - start;
      const tNorm = Math.min(1, elapsed / durationMs);
      ctx!.save();
      ctx!.setTransform(width / 1080, 0, 0, height / 1920, 0, 0);
      drawSlideFrame(ctx!, { ...opts, tNorm });
      ctx!.restore();

      if (elapsed < durationMs) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          if (recorder.state !== "inactive") recorder.stop();
        }, 80);
      }
    }

    requestAnimationFrame(step);
  });
}
