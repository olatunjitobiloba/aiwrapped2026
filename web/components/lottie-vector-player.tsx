"use client";

import { useEffect, useState } from "react";

interface KeyframeEntry {
  t: number;
  s?: number[];
  e?: number[];
}

interface VectorProp {
  a: number;
  k: number | number[] | KeyframeEntry[];
}

interface LottieShape {
  ty: string;
  s?: { k: number[] };
  c?: { k: number[] };
  w?: { k: number };
}

interface LottieLayer {
  nm: string;
  ip: number;
  op: number;
  ks: {
    o?: VectorProp;
    r?: VectorProp;
    p?: VectorProp;
    s?: VectorProp;
  };
  shapes?: LottieShape[];
}

interface LottieDoc {
  fr: number;
  ip: number;
  op: number;
  w: number;
  h: number;
  layers: LottieLayer[];
}

function interpolateProp(prop: VectorProp | undefined, frame: number, fallback: number[]): number[] {
  if (!prop) return fallback;
  if (prop.a === 0) {
    return Array.isArray(prop.k) ? (prop.k as number[]) : [Number(prop.k) || 0];
  }
  const keyframes = Array.isArray(prop.k) ? (prop.k as KeyframeEntry[]) : [];
  if (keyframes.length === 0) return fallback;
  if (frame <= keyframes[0].t) return keyframes[0].s ?? fallback;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const curr = keyframes[i];
    const next = keyframes[i + 1];
    if (frame >= curr.t && frame <= next.t) {
      const span = Math.max(1, next.t - curr.t);
      const t = Math.min(1, Math.max(0, (frame - curr.t) / span));
      const startArr = curr.s ?? fallback;
      const endArr = curr.e ?? next.s ?? startArr;
      return startArr.map((v, idx) => v + ((endArr[idx] ?? v) - v) * t);
    }
  }
  const last = keyframes[keyframes.length - 1];
  return last.s ?? last.e ?? fallback;
}

/**
 * Dependency-free Bodymovin/Lottie shape-layer SVG player for lightweight vector assets.
 */
export function LottieVectorPlayer({
  src = "/animations/sonar-pulse.json",
  className = "h-12 w-12",
}: {
  src?: string;
  className?: string;
}) {
  const [doc, setDoc] = useState<LottieDoc | null>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(src)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LottieDoc | null) => {
        if (active && data && Array.isArray(data.layers)) {
          setDoc(data);
        }
      })
      .catch(() => {
        // Fallback circles render below if fetch is unavailable
      });
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    if (!doc) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFrame(Math.round((doc.op - doc.ip) * 0.35));
      return;
    }

    let raf = 0;
    const start = performance.now();
    const totalFrames = Math.max(1, doc.op - doc.ip);
    const fps = doc.fr || 30;

    function tick(now: number) {
      const elapsedSec = (now - start) * 0.001;
      const currentFrame = doc!.ip + ((elapsedSec * fps) % totalFrames);
      setFrame(currentFrame);
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [doc]);

  const w = doc?.w || 120;
  const h = doc?.h || 120;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className={className}
    >
      {doc ? (
        doc.layers.map((layer, idx) => {
          const pos = interpolateProp(layer.ks.p, frame, [w / 2, h / 2]);
          const scale = interpolateProp(layer.ks.s, frame, [100, 100]);
          const opacity = (interpolateProp(layer.ks.o, frame, [100])[0] ?? 100) / 100;
          const ellipse = layer.shapes?.find((s) => s.ty === "el");
          const stroke = layer.shapes?.find((s) => s.ty === "st");
          const rx = ((ellipse?.s?.k?.[0] ?? 80) / 2) * ((scale[0] ?? 100) / 100);
          const ry = ((ellipse?.s?.k?.[1] ?? 80) / 2) * ((scale[1] ?? 100) / 100);
          const col = stroke?.c?.k ?? [1, 1, 1];
          const strokeRgb = `rgb(${Math.round((col[0] ?? 1) * 255)}, ${Math.round(
            (col[1] ?? 1) * 255
          )}, ${Math.round((col[2] ?? 1) * 255)})`;

          return (
            <ellipse
              key={`${layer.nm}-${idx}`}
              cx={pos[0] ?? w / 2}
              cy={pos[1] ?? h / 2}
              rx={Math.max(1, rx)}
              ry={Math.max(1, ry)}
              fill="none"
              stroke={strokeRgb}
              strokeOpacity={Math.max(0, Math.min(1, opacity))}
              strokeWidth={stroke?.w?.k ?? 2.5}
            />
          );
        })
      ) : (
        <circle
          cx={w / 2}
          cy={h / 2}
          r={w * 0.32}
          fill="none"
          stroke="rgba(165, 180, 252, 0.7)"
          strokeWidth={2.5}
        />
      )}
      <circle cx={w / 2} cy={h / 2} r={5} fill="#FFFFFF" />
    </svg>
  );
}
