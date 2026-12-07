"use client";

import type { WrappedReportPayload, WrappedSlide } from "./types";
import type { ChromaFraming } from "@/components/chroma-shader-canvas";
import { buildFriendChallengeData } from "./invite-challenge";
import { isMissingMonthTopic } from "./month-sanitizer";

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
    gradA: "rgba(99, 102, 241, 0.88)",
    gradB: "rgba(52, 211, 153, 0.80)",
    waveC: "rgba(56, 189, 248, 0.62)",
    accent: "#A5B4FC",
  },
  {
    id: "chroma",
    label: "Indigo Aura",
    swatch: "linear-gradient(135deg,#4F46E5,#38BDF8)",
    gradA: "rgba(79, 70, 229, 0.92)",
    gradB: "rgba(56, 189, 248, 0.84)",
    waveC: "rgba(165, 180, 252, 0.65)",
    accent: "#818CF8",
  },
  {
    id: "emerald",
    label: "Neon Mint",
    swatch: "linear-gradient(135deg,#059669,#34D399)",
    gradA: "rgba(16, 185, 129, 0.90)",
    gradB: "rgba(56, 189, 248, 0.74)",
    waveC: "rgba(110, 231, 183, 0.60)",
    accent: "#34D399",
  },
  {
    id: "coral",
    label: "Electric Sunset",
    swatch: "linear-gradient(135deg,#E11D48,#FB7185)",
    gradA: "rgba(244, 63, 94, 0.90)",
    gradB: "rgba(251, 146, 60, 0.80)",
    waveC: "rgba(192, 132, 252, 0.60)",
    accent: "#FB7185",
  },
  {
    id: "noir",
    label: "Midnight Silver",
    swatch: "linear-gradient(135deg,#52525B,#E4E4E7)",
    gradA: "rgba(161, 161, 170, 0.68)",
    gradB: "rgba(99, 102, 241, 0.48)",
    waveC: "rgba(228, 228, 231, 0.36)",
    accent: "#E4E4E7",
  },
];

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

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
 * Draws the organic top/bottom Spotify Wrapped Chroma backdrop with matte dark center so typography
 * stands out cleanly and shared cards match the live story canvas.
 */
function paintSpotifyChromaBackdrop(
  ctx: CanvasRenderingContext2D,
  themeId: StoryThemeId,
  framing: ChromaFraming,
  shaderCanvas: HTMLCanvasElement | null
) {
  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];

  ctx.fillStyle = "#111216";
  ctx.fillRect(0, 0, 1080, 1920);

  // Use live WebGL shader frame directly when on Auto theme and non-blank
  let drewShader = false;
  if (themeId === "auto" && shaderCanvas && shaderCanvas.width > 0 && shaderCanvas.height > 0) {
    try {
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(shaderCanvas, 0, 0, 1080, 1920);
      ctx.restore();
      drewShader = true;
    } catch {
      drewShader = false;
    }
  }

  // Always paint crisp Chroma contours so Safari/mobile exports never render dark or flat
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  const gTop = ctx.createRadialGradient(540, 105, 18, 540, 210, 610);
  gTop.addColorStop(0, drewShader ? "rgba(255,255,255,0.22)" : "#FFFFFF");
  gTop.addColorStop(0.24, theme.gradA);
  gTop.addColorStop(0.58, theme.gradB);
  gTop.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, 1080, 880);

  const gBot = ctx.createRadialGradient(540, 1815, 22, 540, 1710, 620);
  gBot.addColorStop(0, drewShader ? "rgba(255,255,255,0.20)" : "#FFFFFF");
  gBot.addColorStop(0.24, theme.gradB);
  gBot.addColorStop(0.58, theme.waveC);
  gBot.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 1040, 1080, 880);

  if (framing === "sonar" || framing === "ring") {
    ctx.lineWidth = 7;
    for (let r = 0; r < 3; r++) {
      ctx.globalAlpha = 0.28 - r * 0.06;
      ctx.strokeStyle = r % 2 === 0 ? theme.accent : "#34D399";
      ctx.beginPath();
      ctx.ellipse(540, 150, 220 + r * 145, 95 + r * 58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(540, 1770, 220 + r * 145, 95 + r * 58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (framing === "warp") {
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.accent;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.moveTo(540 + Math.cos(ang) * 320, 960 + Math.sin(ang) * 460);
      ctx.lineTo(540 + Math.cos(ang) * 580, 960 + Math.sin(ang) * 840);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Gentle center vignette matching Spotify Wrapped's matte dark center while keeping edges glowing
  const centerMask = ctx.createRadialGradient(540, 940, 120, 540, 940, 760);
  centerMask.addColorStop(0, "rgba(17, 18, 22, 0.72)");
  centerMask.addColorStop(0.72, "rgba(17, 18, 22, 0.42)");
  centerMask.addColorStop(1, "rgba(17, 18, 22, 0.0)");
  ctx.fillStyle = centerMask;
  ctx.fillRect(0, 0, 1080, 1920);
}

/**
 * Clean Spotify-style footer: left crisp AW glyph, right crisp AIWRAPPED2026.VERCEL.APP link.
 */
function paintSpotifyFooter(ctx: CanvasRenderingContext2D, accentHex: string) {
  // Subtle minimalist AW emblem (bottom-left, matching Spotify icon style)
  ctx.save();
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.9;
  fillRoundRect(ctx, 88, 1784, 72, 72, 20);
  ctx.fill();

  ctx.fillStyle = "#111216";
  ctx.font = "900 30px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AW", 124, 1821);
  ctx.restore();

  // Uppercase site link bottom-right (matching SPOTIFY.COM/WRAPPED)
  ctx.save();
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.92;
  ctx.font = "800 30px sans-serif";
  ctx.fillText("AIWRAPPED2026.VERCEL.APP", 992, 1821);
  ctx.restore();
}

const SEASON_LABELS: Record<string, { title: string; months: string; color: string }> = {
  Q1: { title: "Early 2026", months: "January to March", color: "#818CF8" },
  Q2: { title: "Spring 2026", months: "April to June", color: "#F472B6" },
  Q3: { title: "Summer 2026", months: "July to September", color: "#34D399" },
  Q4: { title: "Late 2026", months: "October to December", color: "#38BDF8" },
};

/**
 * Renders the exact active slide visual at 1080x1920 as a clean Spotify-style shareable PNG.
 */
export async function renderActiveSlidePngBlob({
  report,
  slide,
  shaderCanvas,
  themeId = "auto",
  framing = "edges",
  activeCardIdx = 0,
  posterTheme = 0,
}: {
  report: WrappedReportPayload;
  slide: WrappedSlide;
  shaderCanvas: HTMLCanvasElement | null;
  themeId?: StoryThemeId;
  framing?: ChromaFraming;
  activeCardIdx?: number;
  posterTheme?: number;
}): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];
  const cx = 540;

  paintSpotifyChromaBackdrop(ctx, themeId, framing, shaderCanvas);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (slide.kind === "title_2026") {
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 30px monospace";
    ctx.fillText((slide.setupLine || "YOU & YOUR AI, ALL YEAR LONG").toUpperCase(), cx, 710);

    const gText = ctx.createLinearGradient(240, 790, 840, 960);
    gText.addColorStop(0, "#A5B4FC");
    gText.addColorStop(0.4, "#4ADE80");
    gText.addColorStop(0.75, "#38BDF8");
    gText.addColorStop(1, "#FB7185");
    ctx.fillStyle = gText;
    ctx.font = "900 italic 198px sans-serif";
    ctx.fillText("2026", cx, 920);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "300 italic 58px sans-serif";
    ctx.fillText("WRAPPED", cx, 1005);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 30px monospace";
    ctx.fillText("EVERY AI  ·  ONE STORY", cx, 1110);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 34px sans-serif";
    ctx.fillText(slide.subtitle, cx, 1175, 860);

    if (slide.detail) {
      ctx.fillStyle = theme.accent;
      ctx.font = "600 28px monospace";
      ctx.fillText(slide.detail, cx, 1235, 860);
    }
  } else if (slide.kind === "first_chat_zoom") {
    const sqGrad = ctx.createLinearGradient(350, 490, 730, 870);
    sqGrad.addColorStop(0, "#6366F1");
    sqGrad.addColorStop(0.45, "#4ADE80");
    sqGrad.addColorStop(1, "#FB7185");
    ctx.fillStyle = sqGrad;
    fillRoundRect(ctx, 350, 490, 380, 380, 48);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "700 24px monospace";
    ctx.fillText("CHAPTER 01", 392, 558);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 44px sans-serif";
    drawWrappedText(ctx, slide.subtitle || "Early 2026", 392, 760, 296, 52, 2);

    ctx.textAlign = "center";
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 32px sans-serif";
    ctx.fillText("Remember our very first chat of the year?", cx, 980);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 58px sans-serif";
    const endY = drawWrappedText(ctx, slide.stat, cx, 1070, 860, 68, 2);
    ctx.fillStyle = theme.accent;
    ctx.font = "600 28px monospace";
    const peakText =
      slide.detail && slide.detail !== "Full Year"
        ? `That sparked a whole year ending in ${slide.detail}`
        : "You & your AI before 2026 got chaotic";
    ctx.fillText(peakText, cx, endY + 46, 860);
  } else if (slide.kind === "escalating_counter") {
    ctx.fillStyle = "#FB7185";
    ctx.font = "700 40px sans-serif";
    ctx.fillText("Wait, how?", cx, 670);

    ctx.fillStyle = "#FB7185";
    ctx.font = "900 176px sans-serif";
    ctx.fillText(slide.stat, cx, 885, 900);

    ctx.fillStyle = "#FB7185";
    ctx.font = "700 42px sans-serif";
    ctx.fillText(slide.counterUnit || "questions & messages", cx, 965);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 36px sans-serif";
    ctx.fillText(slide.subtitle, cx, 1075, 860);

    if (slide.detail) {
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "600 28px monospace";
      ctx.fillText(slide.detail, cx, 1140, 860);
    }
  } else if (slide.kind === "global_rank") {
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
    fillRoundRect(ctx, 320, 470, 440, 64, 32);
    ctx.fill();
    ctx.strokeStyle = "rgba(52, 211, 153, 0.42)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 26px monospace";
    ctx.fillText(report.global_rank?.badge || "HOW ACTIVE YOU WERE", cx, 512);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 30px sans-serif";
    ctx.fillText(
      `Across ${report.total_prompts.toLocaleString()} messages in 2026`,
      cx,
      595
    );

    const gRank = ctx.createLinearGradient(220, 690, 860, 820);
    gRank.addColorStop(0, "#34D399");
    gRank.addColorStop(0.55, "#A5B4FC");
    gRank.addColorStop(1, "#38BDF8");
    ctx.fillStyle = gRank;
    ctx.font = "900 156px sans-serif";
    ctx.fillText(slide.stat || report.global_rank?.percentile || "Top 2.1%", cx, 785, 900);

    ctx.fillStyle = "#F4F4F5";
    ctx.font = "700 32px sans-serif";
    ctx.fillText("OF AI USERS WORLDWIDE", cx, 865);

    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    fillRoundRect(ctx, 180, 955, 720, 260, 36);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.stroke();

    const score = report.global_rank?.score ?? 89;
    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 24px monospace";
    ctx.fillText("ACTIVITY SCORE", 232, 1025);
    ctx.textAlign = "right";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 36px monospace";
    ctx.fillText(`${score} / 100`, 848, 1028);

    ctx.fillStyle = "rgba(255,255,255,0.14)";
    fillRoundRect(ctx, 232, 1068, 616, 18, 9);
    ctx.fill();
    const gBar = ctx.createLinearGradient(232, 0, 848, 0);
    gBar.addColorStop(0, "#34D399");
    gBar.addColorStop(1, "#6366F1");
    ctx.fillStyle = gBar;
    fillRoundRect(ctx, 232, 1068, Math.round(616 * Math.min(1, Math.max(0.2, score / 100))), 18, 9);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#C7D2FE";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(slide.detail || report.global_rank?.top_category_rank || "", cx, 1160, 640);
  } else if (slide.kind === "globe_pulse") {
    const gGlobe = ctx.createRadialGradient(485, 575, 20, cx, 640, 170);
    gGlobe.addColorStop(0, "#4ADE80");
    gGlobe.addColorStop(0.5, "#3B82F6");
    gGlobe.addColorStop(1, "#312E81");
    ctx.fillStyle = gGlobe;
    ctx.beginPath();
    ctx.arc(cx, 640, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(cx, 640, 74, 155, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, 640, 155, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 26px monospace";
    ctx.fillText("EVERYONE ON AI IN 2026", cx, 905);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 108px sans-serif";
    ctx.fillText("309M+ chats", cx, 1030, 880);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 34px sans-serif";
    drawWrappedText(
      ctx,
      `People sent 309M+ messages to AI worldwide this year, and ${report.total_prompts.toLocaleString()} were yours.`,
      cx,
      1115,
      820,
      48,
      2
    );
  } else if (slide.kind === "category_count") {
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 34px sans-serif";
    ctx.fillText(slide.setupLine || "Look at everything we got into", cx, 560);

    ctx.fillStyle = "#6EE7B7";
    ctx.font = "900 205px sans-serif";
    ctx.fillText(slide.stat, cx, 770);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 40px sans-serif";
    ctx.fillText(slide.subtitle, cx, 855);

    const pills = (slide.pills ?? []).slice(0, 8);
    pills.forEach((pill, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 110 : 556;
      const y = 945 + row * 108;
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      fillRoundRect(ctx, x, y, 414, 84, 42);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#E4E4E7";
      ctx.font = "600 27px sans-serif";
      ctx.fillText(pill, x + 207, y + 52, 360);
    });

    if (slide.detail) {
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "600 26px monospace";
      ctx.fillText(slide.detail, cx, 1435, 860);
    }
  } else if (slide.kind === "ranked_list") {
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 26px monospace";
    ctx.fillText("TAP ANY VIBE TO PEEK INSIDE", cx, 430);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText(slide.stat || "Our Top 5", cx, 520);

    const items = (slide.items ?? []).slice(0, 5);
    let yCursor = 620;
    items.forEach((item, idx) => {
      const isTop = idx === 0;
      const rowH = isTop && item.highlights?.length ? 210 : 140;
      ctx.fillStyle = isTop ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.34)";
      fillRoundRect(ctx, 96, yCursor, 888, rowH, 24);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#71717A";
      ctx.font = "700 30px monospace";
      ctx.fillText(`${idx + 1}`, 132, yCursor + 58);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 34px sans-serif";
      ctx.fillText(item.label, 194, yCursor + 58, 560);

      if (typeof item.pct === "number") {
        ctx.textAlign = "right";
        ctx.fillStyle = "#D4D4D8";
        ctx.font = "700 30px monospace";
        ctx.fillText(`${item.pct}%`, 948, yCursor + 58);

        ctx.fillStyle = "rgba(255,255,255,0.12)";
        fillRoundRect(ctx, 194, yCursor + 84, 754, 12, 6);
        ctx.fill();
        ctx.fillStyle = item.accent || theme.accent;
        fillRoundRect(
          ctx,
          194,
          yCursor + 84,
          Math.max(44, Math.round(754 * (item.pct / 100))),
          12,
          6
        );
        ctx.fill();
      }

      if (isTop && item.highlights?.length) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#C7D2FE";
        ctx.font = "500 25px sans-serif";
        item.highlights.slice(0, 2).forEach((hl, hIdx) => {
          ctx.fillText(`• ${hl}`, 206, yCursor + 138 + hIdx * 38, 720);
        });
      }

      yCursor += rowH + 22;
    });
  } else if (slide.kind === "category_spotlight") {
    const rankNum = slide.subtitle || "#1";
    const sqG = ctx.createLinearGradient(448, 430, 632, 614);
    sqG.addColorStop(0, "#4F46E5");
    sqG.addColorStop(0.55, "#10B981");
    sqG.addColorStop(1, "#38BDF8");
    ctx.fillStyle = sqG;
    fillRoundRect(ctx, 448, 430, 184, 184, 40);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 54px monospace";
    ctx.fillText(rankNum, cx, 540);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 28px monospace";
    ctx.fillText(slide.setupLine || "", cx, 690, 860);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText(slide.stat, cx, 785, 880);

    (slide.pills ?? []).slice(0, 5).forEach((hl, idx) => {
      const y = 860 + idx * 126;
      ctx.fillStyle = "rgba(0,0,0,0.44)";
      fillRoundRect(ctx, 96, y, 888, 102, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "700 26px monospace";
      ctx.fillText(`0${idx + 1}`, 136, y + 60);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 32px sans-serif";
      ctx.fillText(hl, 212, y + 60, 730);
    });

    if (slide.detail) {
      ctx.textAlign = "center";
      ctx.fillStyle = theme.accent;
      ctx.font = "600 26px monospace";
      ctx.fillText(slide.detail, cx, 1550, 860);
    }
  } else if (slide.kind === "seasonal_eras") {
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 26px monospace";
    ctx.fillText("SAME US, DIFFERENT CHAPTERS", cx, 390);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 58px sans-serif";
    ctx.fillText(slide.subtitle || "How your year evolved", cx, 470, 880);

    const orbColors = ["#818CF8", "#F472B6", "#34D399", "#38BDF8"];
    const labels = ["Early", "Spring", "Summer", "Late"];
    orbColors.forEach((col, idx) => {
      const ox = 330 + idx * 140;
      const oy = 610;
      const gOrb = ctx.createRadialGradient(ox - 18, oy - 18, 6, ox, oy, 64);
      gOrb.addColorStop(0, col);
      gOrb.addColorStop(1, "rgba(22,22,26,0.92)");
      ctx.fillStyle = gOrb;
      ctx.beginPath();
      ctx.arc(ox, oy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = idx === 3 ? "rgba(255,255,255,0.65)" : "rgba(255,255,255,0.22)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 24px monospace";
      ctx.fillText(labels[idx], ox, oy + 8);
    });

    (slide.eras ?? []).slice(0, 4).forEach((era, idx) => {
      const meta = SEASON_LABELS[era.quarter] ?? {
        title: era.quarter,
        months: era.months,
        color: theme.accent,
      };
      const y = 740 + idx * 220;
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      fillRoundRect(ctx, 96, y, 888, 188, 30);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = meta.color;
      ctx.font = "700 26px monospace";
      ctx.fillText(`${meta.title}  ·  ${meta.months}`, 140, y + 54, 520);

      ctx.textAlign = "right";
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "600 24px monospace";
      ctx.fillText(era.headline_category, 940, y + 54, 280);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      const verifiedMonths = (era.month_breakdown ?? []).filter(
        (m) => !isMissingMonthTopic(m.topic)
      );
      if (verifiedMonths.length > 0) {
        const line = verifiedMonths
          .slice(0, 3)
          .map((m) => `${m.month}: ${m.topic}`)
          .join("  ·  ");
        ctx.font = "600 26px sans-serif";
        drawWrappedText(ctx, line, 140, y + 108, 800, 36, 2);
      } else {
        ctx.font = "700 34px sans-serif";
        const safeHl = isMissingMonthTopic(era.highlight)
          ? "Picked up momentum in later months"
          : era.highlight;
        drawWrappedText(ctx, safeHl, 140, y + 118, 800, 42, 2);
      }
    });
  } else if (slide.kind === "relationship_status") {
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 32px sans-serif";
    ctx.fillText("Your best-friend AI dynamic", cx, 540);

    const orb = ctx.createLinearGradient(420, 620, 660, 860);
    orb.addColorStop(0, "#4F46E5");
    orb.addColorStop(0.55, "#2DD4BF");
    orb.addColorStop(1, "#F472B6");
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(cx, 735, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Minimalist lock silhouette inside circle
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, 712, 26, Math.PI, 0);
    ctx.stroke();
    fillRoundRect(ctx, cx - 36, 718, 72, 54, 12);
    ctx.stroke();

    if (slide.statusBadge) {
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      fillRoundRect(ctx, 320, 910, 440, 56, 28);
      ctx.fill();
      ctx.fillStyle = "#C7D2FE";
      ctx.font = "700 24px monospace";
      ctx.fillText(slide.statusBadge, cx, 947, 410);
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText(slide.stat, cx, 1065, 880);

    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 34px sans-serif";
    const bot = drawWrappedText(ctx, slide.subtitle, cx, 1145, 760, 46, 2);

    if (slide.detail) {
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "600 26px monospace";
      ctx.fillText(slide.detail, cx, bot + 42, 820);
    }
  } else if (slide.kind === "thinking_age") {
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "600 36px sans-serif";
    ctx.fillText("My AI thinking age", cx, 670);

    ctx.fillStyle = "#A5B4FC";
    ctx.font = "900 245px sans-serif";
    ctx.fillText(slide.stat || String(report.thinking_age?.age ?? 25), cx, 935);

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "500 36px sans-serif";
    drawWrappedText(ctx, slide.subtitle, cx, 1045, 780, 48, 2);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 26px monospace";
    ctx.fillText("Based on your favorite topics and chat hours", cx, 1175, 840);
  } else if (slide.kind === "thinking_place") {
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 26px monospace";
    ctx.fillText("WHERE YOU LOCKED IN", cx, 470);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 66px sans-serif";
    ctx.fillText(slide.stat, cx, 555, 880);

    const gRoom = ctx.createLinearGradient(120, 640, 120, 1180);
    gRoom.addColorStop(0, "#161938");
    gRoom.addColorStop(0.7, "#0B1020");
    gRoom.addColorStop(1, "#08090C");
    ctx.fillStyle = gRoom;
    fillRoundRect(ctx, 120, 640, 840, 520, 38);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(253, 230, 138, 0.85)";
    ctx.font = "700 22px monospace";
    ctx.fillText("FOCUS DESK", 168, 704);
    ctx.textAlign = "right";
    ctx.fillText("DEEP WORK", 912, 704);

    // Warm lamp aura
    const lamp = ctx.createRadialGradient(cx, 845, 10, cx, 845, 95);
    lamp.addColorStop(0, "rgba(252, 211, 77, 0.65)");
    lamp.addColorStop(1, "rgba(252, 211, 77, 0)");
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(cx, 845, 95, 0, Math.PI * 2);
    ctx.fill();

    // Monitor mockup
    ctx.fillStyle = "#121629";
    fillRoundRect(ctx, 370, 885, 340, 175, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(165, 180, 252, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#818CF8";
    fillRoundRect(ctx, 405, 922, 165, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#34D399";
    fillRoundRect(ctx, 405, 958, 240, 16, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    fillRoundRect(ctx, 405, 994, 120, 16, 8);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "500 32px sans-serif";
    ctx.fillText(`${slide.detail || report.peak_window || "Active year-round"} · ${slide.subtitle}`, cx, 1265, 860);
  } else if (slide.kind === "throwbacks") {
    ctx.fillStyle = theme.accent;
    ctx.font = "700 26px monospace";
    ctx.fillText("2026 REWIND  ·  TIME MACHINE", cx, 420);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText("Wait, remember THIS?", cx, 515);

    (slide.pills ?? report.throwback_memories ?? []).slice(0, 3).forEach((mem, idx) => {
      const y = 605 + idx * 245;
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      fillRoundRect(ctx, 96, y, 888, 210, 34);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#F4F4F5";
      ctx.font = "600 32px sans-serif";
      drawWrappedText(ctx, `"${mem}"`, 144, y + 72, 792, 46, 3);
    });

    if (slide.detail) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#FBBF24";
      ctx.font = "700 28px monospace";
      ctx.fillText(slide.detail, cx, 1410, 860);
    }
  } else if (slide.kind === "trading_cards") {
    const cats = report.life_categories ?? [];
    const targetCat = cats[Math.min(activeCardIdx, Math.max(0, cats.length - 1))];
    const rankNum = targetCat ? activeCardIdx + 1 : 1;
    const cardTitle = targetCat ? targetCat.name : report.top_provider;
    const cardShare = targetCat ? `${targetCat.share_pct}% share` : "100% focus";
    const cardDepth = targetCat ? `${targetCat.highlights.length} ITEMS` : "100% LOGS";

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 26px monospace";
    ctx.fillText(`YOUR TOP ${Math.max(1, Math.min(5, cats.length))} PACK  ·  #${rankNum}`, cx, 445);

    // Peeking side card silhouettes matching UI
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    fillRoundRect(ctx, 145, 595, 110, 620, 32);
    ctx.fill();
    ctx.stroke();
    fillRoundRect(ctx, 825, 595, 110, 620, 32);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Main Holo Trading Card
    const cardX = 240;
    const cardY = 530;
    const cardW = 600;
    const cardH = 740;
    const cardG = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    cardG.addColorStop(0, "#1E3A8A");
    cardG.addColorStop(0.5, "#2563EB");
    cardG.addColorStop(1, "#38BDF8");
    ctx.fillStyle = cardG;
    fillRoundRect(ctx, cardX, cardY, cardW, cardH, 42);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.34)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Vertical right strip matching `2026 WRAPPED` spine on card
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + cardW - 86, cardY + 34);
    ctx.lineTo(cardX + cardW - 86, cardY + cardH - 34);
    ctx.stroke();

    ctx.save();
    ctx.translate(cardX + cardW - 44, cardY + cardH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "700 24px monospace";
    ctx.fillText("2026 WRAPPED", 0, 8);
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    fillRoundRect(ctx, cardX + 42, cardY + 42, 86, 48, 24);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 26px monospace";
    ctx.fillText(`#${rankNum}`, cardX + 64, cardY + 75);

    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = "600 24px monospace";
    ctx.fillText("TOP CATEGORY", cardX + 42, cardY + 320);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 54px sans-serif";
    drawWrappedText(ctx, cardTitle, cardX + 42, cardY + 392, 430, 64, 2);

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(cardX + 42, cardY + 565);
    ctx.lineTo(cardX + cardW - 115, cardY + 565);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "600 20px monospace";
    ctx.fillText("STAT", cardX + 42, cardY + 615);
    ctx.fillText("DEPTH", cardX + 275, cardY + 615);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 28px monospace";
    ctx.fillText(cardShare, cardX + 42, cardY + 662, 215);
    ctx.fillText(cardDepth, cardX + 275, cardY + 662, 190);
  } else if (slide.kind === "ai_timeline") {
    ctx.fillStyle = theme.accent;
    ctx.font = "700 26px monospace";
    ctx.fillText("2026 AI TIMELINE", cx, 360);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 62px sans-serif";
    ctx.fillText("How the year moved", cx, 440);

    // Top 2-col card: Started With | Peak Era
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    fillRoundRect(ctx, 96, 495, 888, 170, 32);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 22px monospace";
    ctx.fillText("STARTED WITH", 140, 550);
    ctx.fillText("PEAK ERA", 560, 550);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 34px sans-serif";
    ctx.fillText(report.first_seen_label || "Early 2026", 140, 610, 390);
    ctx.fillStyle = "#6EE7B7";
    ctx.fillText(report.peak_month || "Full Year", 560, 610, 380);

    // Monthly Curve Box
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    fillRoundRect(ctx, 96, 705, 888, 390, 32);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.stroke();

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 26px sans-serif";
    ctx.fillText("2026 Usage Momentum", 140, 765);
    ctx.textAlign = "right";
    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 26px monospace";
    ctx.fillText(`Peak: ${report.peak_month || "October"}`, 940, 765);

    const counts = report.monthly_activity?.length === 12
      ? report.monthly_activity
      : [1, 2, 3, 2, 4, 3, 5, 4, 6, 8, 7, 5];
    const maxV = Math.max(1, ...counts);
    let peakI = 0;
    counts.forEach((v, idx) => {
      if (v > counts[peakI]) peakI = idx;
    });

    const pts = counts.map((v, idx) => ({
      x: 150 + (idx / 11) * 780,
      y: 1005 - (v / maxV) * 165,
    }));

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      ctx.bezierCurveTo(midX, pts[i].y, midX, pts[i + 1].y, pts[i + 1].x, pts[i + 1].y);
    }
    const lineStroke = ctx.createLinearGradient(150, 0, 930, 0);
    lineStroke.addColorStop(0, "#6366F1");
    lineStroke.addColorStop(0.55, "#34D399");
    lineStroke.addColorStop(1, "#38BDF8");
    ctx.strokeStyle = lineStroke;
    ctx.lineWidth = 7;
    ctx.stroke();

    pts.forEach((p, idx) => {
      ctx.fillStyle = idx === peakI ? "#34D399" : "#E4E4E7";
      ctx.beginPath();
      ctx.arc(p.x, p.y, idx === peakI ? 11 : 5, 0, Math.PI * 2);
      ctx.fill();
    });

    const labels = ["Jan", "Mar", "May", "Jul", "Sep", "Dec"];
    ctx.textAlign = "center";
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 22px monospace";
    labels.forEach((m, i) => {
      ctx.fillText(m, 150 + (i / 5) * 780, 1058);
    });

    // YOUR TOP AIS Card
    const topAIs = report.provider_breakdown.slice(0, 3);
    if (topAIs.length > 0) {
      const boxH = 110 + topAIs.length * 88;
      ctx.fillStyle = "rgba(0,0,0,0.44)";
      fillRoundRect(ctx, 96, 1135, 888, boxH, 32);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "700 24px monospace";
      ctx.fillText("YOUR TOP AIS  ·  RANKED", 140, 1192);

      topAIs.forEach((ai, i) => {
        const y = 1265 + i * 86;
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 32px sans-serif";
        ctx.fillText(`${i + 1}. ${ai.display_name}`, 140, y, 580);

        ctx.textAlign = "right";
        ctx.fillStyle = theme.accent;
        ctx.font = "700 32px monospace";
        ctx.fillText(`${ai.share_pct}%`, 940, y);

        ctx.fillStyle = "rgba(255,255,255,0.12)";
        fillRoundRect(ctx, 140, y + 18, 800, 10, 5);
        ctx.fill();
        const barG = ctx.createLinearGradient(140, 0, 940, 0);
        barG.addColorStop(0, "#6366F1");
        barG.addColorStop(1, "#34D399");
        ctx.fillStyle = barG;
        fillRoundRect(
          ctx,
          140,
          y + 18,
          Math.max(48, Math.round(800 * (Math.min(100, ai.share_pct) / 100))),
          10,
          5
        );
        ctx.fill();
      });
    }
  } else if (slide.kind === "all_categories") {
    const cats = (report.life_categories ?? []).slice(0, 15);
    const active = cats[0];
    ctx.fillStyle = "#6EE7B7";
    ctx.font = "700 26px monospace";
    ctx.fillText(`FULL ARCHIVE  ·  ${cats.length} CATEGORIES`, cx, 405);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 58px sans-serif";
    ctx.fillText(active?.name || "All Topics", cx, 485, 860);

    if (active) {
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      fillRoundRect(ctx, 96, 560, 888, 920, 34);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 36px sans-serif";
      ctx.fillText(active.name, 144, 635, 620);
      ctx.textAlign = "right";
      ctx.fillStyle = "#6EE7B7";
      ctx.font = "700 34px monospace";
      ctx.fillText(`${active.share_pct}%`, 936, 635);

      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.moveTo(144, 675);
      ctx.lineTo(936, 675);
      ctx.stroke();

      active.highlights.slice(0, 7).forEach((hl, i) => {
        const y = 745 + i * 100;
        ctx.textAlign = "left";
        ctx.fillStyle = "#71717A";
        ctx.font = "700 24px monospace";
        ctx.fillText(String(i + 1).padStart(2, "0"), 144, y);
        ctx.fillStyle = "#E4E4E7";
        ctx.font = "500 31px sans-serif";
        drawWrappedText(ctx, hl, 210, y, 710, 38, 2);
      });
    }
  } else if (slide.kind === "ai_receipt") {
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 24px monospace";
    ctx.fillText("PRINT THE RECEIPT", cx, 355);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 54px sans-serif";
    ctx.fillText("Your 2026 AI Receipt", cx, 425);

    ctx.fillStyle = "#F4F1EA";
    fillRoundRect(ctx, 136, 485, 808, 1140, 34);
    ctx.fill();
    ctx.strokeStyle = "#D6D3CB";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#18181B";
    ctx.font = "800 44px monospace";
    ctx.fillText("AI-WRAPPED RECEIPT", cx, 575);
    ctx.fillStyle = "#52525B";
    ctx.font = "600 22px monospace";
    ctx.fillText("ORDER #2026  ·  FULL-YEAR LOG", cx, 622);

    ctx.strokeStyle = "rgba(24,24,27,0.28)";
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(186, 665);
    ctx.lineTo(894, 665);
    ctx.stroke();

    const rItems = (report.life_categories ?? []).slice(0, 5);
    rItems.forEach((cat, idx) => {
      const y = 740 + idx * 78;
      ctx.textAlign = "left";
      ctx.fillStyle = "#18181B";
      ctx.font = "700 28px monospace";
      ctx.fillText(`0${idx + 1}  ${cat.name.toUpperCase()}`, 186, y, 560);
      ctx.textAlign = "right";
      ctx.fillText(`${cat.share_pct}%`, 894, y);
    });

    ctx.beginPath();
    ctx.moveTo(186, 1135);
    ctx.lineTo(894, 1135);
    ctx.stroke();
    ctx.setLineDash([]);

    const meta: Array<[string, string]> = [
      ["TOTAL MESSAGES", report.total_prompts.toLocaleString()],
      ["GLOBAL RANK", report.global_rank?.percentile || "Top 3.8%"],
      ["AI SCORE", `${report.global_rank?.score ?? 88}/100`],
      ["BUSIEST MONTH", (report.peak_month || "October").toUpperCase()],
    ];
    meta.forEach(([k, v], i) => {
      const y = 1210 + i * 68;
      ctx.textAlign = "left";
      ctx.fillStyle = "#52525B";
      ctx.font = "600 24px monospace";
      ctx.fillText(k, 186, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#18181B";
      ctx.font = "800 26px monospace";
      ctx.fillText(v, 894, y, 420);
    });

    ctx.fillStyle = "#18181B";
    for (let b = 0; b < 44; b++) {
      const bw = b % 3 === 0 ? 8 : b % 2 === 0 ? 4 : 3;
      ctx.fillRect(210 + b * 15, 1485, bw, 76);
    }
  } else if (slide.kind === "summary_poster") {
    const topAI = report.provider_breakdown[0];
    const cardFill =
      posterTheme === 1
        ? "rgba(49, 46, 129, 0.72)"
        : posterTheme === 2
        ? "rgba(17, 17, 20, 0.92)"
        : "rgba(0, 0, 0, 0.62)";

    ctx.fillStyle = cardFill;
    fillRoundRect(ctx, 108, 490, 864, 830, 42);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 22px monospace";
    ctx.fillText("2026 AI SNAPSHOT", 160, 565);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 50px sans-serif";
    ctx.fillText(report.archetype, 160, 628, 520);

    ctx.textAlign = "right";
    ctx.fillStyle = theme.accent;
    ctx.font = "700 26px monospace";
    ctx.fillText(report.relationship_status?.title || "AI Bestie", 920, 628, 280);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(160, 675);
    ctx.lineTo(920, 675);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 22px monospace";
    ctx.fillText("TOP AI USED", 160, 755);
    ctx.fillText("PEAK MONTH", 560, 755);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 38px sans-serif";
    ctx.fillText(
      topAI ? `${topAI.display_name} (${topAI.share_pct}%)` : report.top_provider,
      160,
      812,
      360
    );
    ctx.fillStyle = "#6EE7B7";
    ctx.fillText(report.peak_month || "Full Year", 560, 812, 340);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 22px monospace";
    ctx.fillText("MESSAGES SENT", 160, 945);
    ctx.fillText("THINKING AGE", 560, 945);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 52px monospace";
    ctx.fillText(report.total_prompts.toLocaleString(), 160, 1012);
    ctx.fillStyle = theme.accent;
    ctx.fillText(`${report.thinking_age?.age ?? 25} yrs`, 560, 1012);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(160, 1095);
    ctx.lineTo(920, 1095);
    ctx.stroke();

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 22px monospace";
    ctx.fillText("GLOBAL RANK", 160, 1165);
    ctx.fillText("STYLE", 560, 1165);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 34px sans-serif";
    ctx.fillText(report.global_rank?.percentile || "Top 5%", 160, 1222, 350);
    ctx.fillText(report.prompt_style?.title || "Direct", 560, 1222, 340);
  } else if (slide.kind === "wrapped_party") {
    drawChallengeInviteBody(ctx, report, theme.accent);
  } else {
    if (slide.setupLine) {
      ctx.fillStyle = "#D4D4D8";
      ctx.font = "600 34px sans-serif";
      drawWrappedText(ctx, slide.setupLine, cx, 640, 840, 44, 2);
    }

    ctx.fillStyle = theme.accent;
    ctx.font = "900 108px sans-serif";
    const statBottom = drawWrappedText(ctx, slide.stat, cx, 840, 860, 118, 2);

    ctx.fillStyle = "#F4F4F5";
    ctx.font = "500 38px sans-serif";
    const subBottom = drawWrappedText(ctx, slide.subtitle, cx, statBottom + 85, 820, 50, 3);

    if (slide.detail) {
      ctx.fillStyle = theme.accent;
      ctx.font = "600 28px monospace";
      ctx.fillText(slide.detail, cx, subBottom + 65, 820);
    }
  }

  paintSpotifyFooter(ctx, theme.accent);

  return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

function drawChallengeInviteBody(
  ctx: CanvasRenderingContext2D,
  report: WrappedReportPayload,
  accentHex: string
) {
  const challenge = buildFriendChallengeData(report);
  const cx = 540;

  ctx.textAlign = "center";
  ctx.fillStyle = "#6EE7B7";
  ctx.font = "700 26px monospace";
  ctx.fillText("2026 AI WRAPPED CHALLENGE", cx, 430);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 66px sans-serif";
  drawWrappedText(ctx, "Compare your 2026 AI year with mine", cx, 520, 840, 76, 2);

  ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
  fillRoundRect(ctx, 112, 680, 856, 700, 42);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.font = "700 24px monospace";
  ctx.fillText("MY 2026 VIBE", cx, 760);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 58px sans-serif";
  ctx.fillText(challenge.archetype, cx, 835, 780);

  ctx.fillStyle = "#D4D4D8";
  ctx.font = "600 30px sans-serif";
  ctx.fillText(`${challenge.duo}  ·  ${challenge.rank}`, cx, 895, 780);

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.moveTo(164, 945);
  ctx.lineTo(916, 945);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "700 22px monospace";
  ctx.fillText("TOP AI USED", 168, 1020);
  ctx.fillText("THINKING AGE", 560, 1020);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 38px sans-serif";
  ctx.fillText(`${challenge.topAi} (${challenge.topAiPct}%)`, 168, 1076, 360);
  ctx.fillStyle = "#A5B4FC";
  ctx.fillText(`${challenge.thinkingAge} yrs`, 560, 1076, 320);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "700 22px monospace";
  ctx.fillText("MESSAGES", 168, 1190);
  ctx.fillText("PEAK MONTH", 560, 1190);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 38px sans-serif";
  ctx.fillText(challenge.messages.toLocaleString(), 168, 1246, 360);
  ctx.fillStyle = "#6EE7B7";
  ctx.fillText(challenge.peakMonth, 560, 1246, 320);

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 32px sans-serif";
  ctx.fillText("Tap link to see yours & score our match ->", cx, 1495, 860);
}

/**
 * Renders the Spotify-style Friend Challenge Invite Card PNG image.
 */
export async function renderChallengeInvitePngBlob({
  report,
  shaderCanvas,
  themeId = "auto",
}: {
  report: WrappedReportPayload;
  shaderCanvas: HTMLCanvasElement | null;
  themeId?: StoryThemeId;
}): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];
  paintSpotifyChromaBackdrop(ctx, themeId, "sonar", shaderCanvas);
  drawChallengeInviteBody(ctx, report, theme.accent);
  paintSpotifyFooter(ctx, theme.accent);

  return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}
