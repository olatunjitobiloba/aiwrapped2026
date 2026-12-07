"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export type ChromaFraming = "edges" | "ring" | "sonar" | "warp" | "aura" | "ambient";

interface ChromaShaderCanvasProps {
  provider: string;
  framing?: ChromaFraming;
  paused?: boolean;
  className?: string;
}

type RGB = [number, number, number];

// Authentic Spotify Wrapped 2026 thermal iridescent ramps:
// Deep charcoal base -> electric violet/cobalt -> emerald/cyan -> coral/rose -> ice white
const AI_PALETTES: Record<string, [RGB, RGB, RGB, RGB, RGB]> = {
  chatgpt: [
    [0.086, 0.086, 0.094], // #161618
    [0.145, 0.251, 0.690], // #2540B0
    [0.063, 0.725, 0.506], // #10B981
    [0.220, 0.741, 0.973], // #38BDF8
    [0.925, 0.988, 0.969], // #ECFCF7
  ],
  claude: [
    [0.086, 0.086, 0.094], // #161618
    [0.369, 0.180, 0.780], // #5E2EC7
    [0.957, 0.369, 0.435], // #F45E6F
    [0.290, 0.871, 0.502], // #4ADE80
    [0.953, 0.961, 0.988], // #F3F5FC
  ],
  gemini: [
    [0.086, 0.086, 0.094], // #161618
    [0.247, 0.224, 0.784], // #3F39C8
    [0.231, 0.510, 0.965], // #3B82F6
    [0.647, 0.706, 0.988], // #A5B4FC
    [0.933, 0.949, 1.000], // #EEF2FF
  ],
  deepseek: [
    [0.086, 0.086, 0.094], // #161618
    [0.118, 0.251, 0.686], // #1E40AF
    [0.024, 0.714, 0.831], // #06B6D4
    [0.290, 0.871, 0.502], // #4ADE80
    [0.925, 0.996, 1.000], // #ECFEFF
  ],
  default: [
    [0.086, 0.086, 0.094], // #161618
    [0.388, 0.400, 0.945], // #6366F1 (Electric Violet)
    [0.290, 0.871, 0.502], // #4ADE80 (Spotify Lime/Emerald)
    [0.984, 0.443, 0.522], // #FB7185 (Coral Rose)
    [0.878, 0.949, 0.996], // #E0F2FE (Ice White)
  ],
};

function getPaletteForProvider(provider: string): [RGB, RGB, RGB, RGB, RGB] {
  const key = provider.toLowerCase();
  if (key.includes("chatgpt") || key.includes("openai") || key.includes("codex")) {
    return AI_PALETTES.chatgpt;
  }
  if (key.includes("claude")) return AI_PALETTES.claude;
  if (key.includes("gemini") || key.includes("antigravity")) return AI_PALETTES.gemini;
  if (key.includes("deepseek")) return AI_PALETTES.deepseek;
  return AI_PALETTES.default;
}

const VERTEX_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Replicates Spotify Wrapped 2026 edge-framing Chroma Waves & Stadium Ring:
// Clean matte charcoal center (#161618) + iridescent thermal contour ripples at top/bottom or perimeter
const FRAGMENT_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform float u_mode; // 0.0 = edges, 1.0 = ring, 2.0 = ambient, 3.0 = sonar, 4.0 = warp, 5.0 = aura
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform vec3 u_c4;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

vec3 colorama(float t) {
  float x = clamp(t, 0.0, 1.0);
  if (x < 0.24) return mix(u_c0, u_c1, smoothstep(0.0, 0.24, x));
  if (x < 0.52) return mix(u_c1, u_c2, smoothstep(0.24, 0.52, x));
  if (x < 0.80) return mix(u_c2, u_c3, smoothstep(0.52, 0.80, x));
  return mix(u_c3, u_c4, smoothstep(0.80, 1.0, x));
}

float hashGrain(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 centered = vec2((v_uv.x - 0.5) * aspect, v_uv.y - 0.5);

  // Turbulent displace warp via 2D simplex noise
  float n1 = snoise(centered * 2.2 + vec2(u_time * 0.16, -u_time * 0.12));
  float n2 = snoise(centered * 3.8 + vec2(-u_time * 0.10, u_time * 0.18));
  vec2 warped = centered + vec2(n1, n2) * 0.11;

  // Iridescent thermal contour bands
  float waveField = 0.5 + 0.5 * sin(length(warped * vec2(1.0, 1.45)) * 16.0 - u_time * 1.35 + n1 * 2.4);

  float mask = 0.0;
  if (u_mode < 0.5) {
    // Mode 0: Top & Bottom framing waves (clean matte charcoal center for razor-sharp type)
    float edgeDist = abs(v_uv.y - 0.5) * 2.0;
    float edgeFade = smoothstep(0.38, 0.96, edgeDist + n1 * 0.12);
    mask = edgeFade * (0.35 + 0.65 * waveField);
  } else if (u_mode < 1.5) {
    // Mode 1: Perimeter stadium ring (Spotify "one-way ticket" frame)
    vec2 box = abs(v_uv - 0.5) * vec2(1.9, 1.85);
    float ringDist = length(max(box - vec2(0.42, 0.52), 0.0));
    float ringBand = smoothstep(0.10, 0.44, ringDist + n1 * 0.08);
    mask = ringBand * (0.38 + 0.62 * waveField);
  } else if (u_mode < 2.5) {
    // Mode 2: Subtle ambient site backdrop
    float topGlow = exp(-dot(v_uv - vec2(0.15 + 0.08 * sin(u_time * 0.2), 0.95), v_uv - vec2(0.15 + 0.08 * sin(u_time * 0.2), 0.95)) * 4.5);
    float botGlow = exp(-dot(v_uv - vec2(0.85 + 0.08 * cos(u_time * 0.18), 0.05), v_uv - vec2(0.85 + 0.08 * cos(u_time * 0.18), 0.05)) * 4.5);
    mask = clamp((topGlow + botGlow) * (0.45 + 0.55 * waveField), 0.0, 0.85);
  } else if (u_mode < 3.5) {
    // Mode 3: Concentric Top/Bottom Sonar Arcs (replicated from AE Motion tutorial d4aMDPr24KM)
    vec2 sonarPos = vec2((v_uv.x - 0.5) * aspect * 1.15, (v_uv.y - 0.5) * 0.85);
    float arcField = 0.5 + 0.5 * sin(length(sonarPos) * 26.0 - u_time * 2.4 + n1 * 1.1);
    float yBand = smoothstep(0.18, 0.55, abs(v_uv.y - 0.5));
    float coneX = smoothstep(0.55, 0.10, abs(v_uv.x - 0.5) * (1.15 - abs(v_uv.y - 0.5)));
    mask = clamp(yBand * coneX * pow(arcField, 1.35) * 1.15, 0.0, 1.0);
  } else if (u_mode < 4.5) {
    // Mode 4: Radial Warp-Speed Streaks (from ScreenRecording contact_sheet_4)
    float radius = length(centered);
    float angle = atan(centered.y, centered.x);
    float rays = pow(0.5 + 0.5 * sin(angle * 18.0 + n1 * 1.6), 3.2);
    float speedBands = pow(0.5 + 0.5 * sin(radius * 18.0 - u_time * 3.8 + sin(angle * 7.0) * 1.2), 1.6);
    float centerHole = smoothstep(0.18, 0.56, radius);
    mask = clamp(rays * speedBands * centerHole * 1.3, 0.0, 1.0);
  } else {
    // Mode 5: Horizontally Stretched Elliptical Halo Aura (from AE Logo Intro HsRGiC1eVk8)
    vec2 stretch = vec2(centered.x * 0.72, centered.y * 2.35);
    float nStretch = snoise(stretch * 1.9 + vec2(u_time * 0.18, -u_time * 0.12));
    float ringDist = length(vec2(centered.x * 0.9, centered.y * 1.35));
    float halo = smoothstep(0.16, 0.44, ringDist + nStretch * 0.09) * smoothstep(0.95, 0.42, ringDist);
    float wavePulse = 0.45 + 0.55 * sin(nStretch * 4.5 - u_time * 1.2);
    mask = clamp(halo * wavePulse * 1.25, 0.0, 1.0);
  }

  vec3 baseDark = vec3(0.086, 0.086, 0.094); // #161618 matte charcoal
  vec3 chromaCol = colorama(clamp(mask * 1.15, 0.0, 1.0));
  vec3 col = mix(baseDark, chromaCol, smoothstep(0.05, 0.65, mask));

  // Optical Glow pass (After Effects ADBE Glo2 equivalent on bright crests)
  vec3 bloom = pow(max(chromaCol - 0.42, 0.0), vec3(1.55)) * 0.88;
  col += bloom * smoothstep(0.16, 0.78, mask);

  // Fine analog film grain
  float grain = (hashGrain(gl_FragCoord.xy + fract(u_time) * 19.0) - 0.5) * 0.032;
  col = clamp(col + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const ChromaShaderCanvas = forwardRef<HTMLCanvasElement, ChromaShaderCanvasProps>(
  function ChromaShaderCanvas(
    { provider, framing = "edges", paused = false, className = "" },
    ref
  ) {
    const internalRef = useRef<HTMLCanvasElement | null>(null);
    const [webglFailed, setWebglFailed] = useState(false);

    useImperativeHandle(ref, () => internalRef.current as HTMLCanvasElement);

    useEffect(() => {
      const canvas = internalRef.current;
      if (!canvas) return;

      const gl = canvas.getContext("webgl", {
        preserveDrawingBuffer: true,
        antialias: false,
        alpha: false,
      });
      if (!gl) {
        setWebglFailed(true);
        return;
      }

      function compile(type: number, src: string): WebGLShader | null {
        const shader = gl!.createShader(type);
        if (!shader) return null;
        gl!.shaderSource(shader, src);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
          gl!.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vs = compile(gl.VERTEX_SHADER, VERTEX_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
      if (!vs || !fs) {
        setWebglFailed(true);
        return;
      }

      const program = gl.createProgram();
      if (!program) {
        setWebglFailed(true);
        return;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        setWebglFailed(true);
        return;
      }
      gl.useProgram(program);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const posLoc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uTime = gl.getUniformLocation(program, "u_time");
      const uRes = gl.getUniformLocation(program, "u_res");
      const uMode = gl.getUniformLocation(program, "u_mode");
      const uC = [
        gl.getUniformLocation(program, "u_c0"),
        gl.getUniformLocation(program, "u_c1"),
        gl.getUniformLocation(program, "u_c2"),
        gl.getUniformLocation(program, "u_c3"),
        gl.getUniformLocation(program, "u_c4"),
      ];

      const palette = getPaletteForProvider(provider);
      uC.forEach((loc, idx) => {
        if (loc) gl.uniform3fv(loc, palette[idx]);
      });

      const modeVal =
        framing === "aura"
          ? 5.0
          : framing === "warp"
          ? 4.0
          : framing === "sonar"
          ? 3.0
          : framing === "ambient"
          ? 2.0
          : framing === "ring"
          ? 1.0
          : 0.0;
      if (uMode) gl.uniform1f(uMode, modeVal);

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      function resize() {
        if (!canvas || !gl) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        if (uRes) gl.uniform2f(uRes, w, h);
      }

      resize();
      window.addEventListener("resize", resize);

      let rafId = 0;
      const startTime = performance.now();

      function renderFrame(now: number) {
        if (!gl) return;
        const elapsed = reducedMotion ? 1.8 : (now - startTime) * 0.001;
        if (uTime) gl.uniform1f(uTime, elapsed);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        if (!reducedMotion && !paused) {
          rafId = requestAnimationFrame(renderFrame);
        }
      }

      rafId = requestAnimationFrame(renderFrame);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        gl.deleteBuffer(buf);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
    }, [provider, framing, paused]);

    if (webglFailed) {
      return (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.35),#161618_55%,rgba(74,222,128,0.28)_100%)] ${className}`}
        />
      );
    }

    return (
      <canvas
        ref={internalRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full block ${className}`}
      />
    );
  }
);
