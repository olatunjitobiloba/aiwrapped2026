"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

interface ChromaShaderCanvasProps {
  provider: string;
  paused?: boolean;
  className?: string;
}

type RGB = [number, number, number];

const AI_PALETTES: Record<string, [RGB, RGB, RGB, RGB, RGB]> = {
  chatgpt: [
    [0.039, 0.059, 0.051], // #0A0F0D
    [0.051, 0.290, 0.243], // #0D4A3E
    [0.063, 0.725, 0.506], // #10B981
    [0.431, 0.906, 0.718], // #6EE7B7
    [0.957, 0.984, 0.969], // #F4FBF7
  ],
  claude: [
    [0.078, 0.063, 0.055], // #14100E
    [0.420, 0.173, 0.106], // #6B2C1B
    [0.886, 0.329, 0.212], // #E25436
    [0.961, 0.620, 0.043], // #F59E0B
    [0.984, 0.973, 0.953], // #FBF8F3
  ],
  gemini: [
    [0.043, 0.055, 0.102], // #0B0E1A
    [0.118, 0.227, 0.541], // #1E3A8A
    [0.231, 0.510, 0.965], // #3B82F6
    [0.545, 0.361, 0.965], // #8B5CF6
    [0.878, 0.906, 1.000], // #E0E7FF
  ],
  deepseek: [
    [0.035, 0.055, 0.078], // #090E14
    [0.086, 0.306, 0.388], // #164E63
    [0.024, 0.714, 0.831], // #06B6D4
    [0.220, 0.741, 0.973], // #38BDF8
    [0.925, 0.996, 1.000], // #ECFEFF
  ],
  default: [
    [0.078, 0.078, 0.086], // #141416
    [0.298, 0.114, 0.584], // #4C1D95
    [0.886, 0.329, 0.212], // #E25436
    [0.961, 0.620, 0.043], // #F59E0B
    [0.984, 0.973, 0.953], // #FBF8F3
  ],
};

function getPaletteForProvider(provider: string): [RGB, RGB, RGB, RGB, RGB] {
  const key = provider.toLowerCase();
  if (key.includes("chatgpt") || key.includes("openai")) return AI_PALETTES.chatgpt;
  if (key.includes("claude")) return AI_PALETTES.claude;
  if (key.includes("gemini")) return AI_PALETTES.gemini;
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

// Replicates Spotify Wrapped Chroma Gradients:
// 1) 2D Simplex Noise UV warp (Turbulent Displace)
// 2) Smooth metaball/ring scalar field
// 3) 5-stop Colorama lookup ramp
// 4) Procedural film grain
const FRAGMENT_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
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
  if (x < 0.25) return mix(u_c0, u_c1, smoothstep(0.0, 0.25, x));
  if (x < 0.52) return mix(u_c1, u_c2, smoothstep(0.25, 0.52, x));
  if (x < 0.78) return mix(u_c2, u_c3, smoothstep(0.52, 0.78, x));
  return mix(u_c3, u_c4, smoothstep(0.78, 1.0, x));
}

float hashGrain(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 uv = vec2((v_uv.x - 0.5) * aspect + 0.5, v_uv.y);

  // Turbulent displace warp via 2D simplex noise
  float n1 = snoise(uv * 2.1 + vec2(u_time * 0.14, -u_time * 0.11));
  float n2 = snoise(uv * 3.4 + vec2(-u_time * 0.09, u_time * 0.16));
  vec2 warped = uv + vec2(n1, n2) * 0.14;

  // Smooth grayscale metaball & ring luminance field
  vec2 c1 = vec2(0.5 + 0.24 * sin(u_time * 0.35), 0.36 + 0.18 * cos(u_time * 0.28));
  vec2 c2 = vec2(0.46 + 0.26 * cos(u_time * 0.27), 0.68 + 0.20 * sin(u_time * 0.32));
  vec2 c3 = vec2(0.52 + 0.18 * sin(u_time * 0.42 + 1.5), 0.52 + 0.22 * cos(u_time * 0.24));

  float b1 = exp(-dot(warped - c1, warped - c1) * 5.2);
  float b2 = exp(-dot(warped - c2, warped - c2) * 4.6);
  float b3 = exp(-dot(warped - c3, warped - c3) * 6.0);
  float ring = 0.22 * sin(length(warped - vec2(0.5, 0.48)) * 12.0 - u_time * 0.8);

  float lum = clamp(b1 * 0.65 + b2 * 0.58 + b3 * 0.48 + ring * 0.25 + 0.08, 0.0, 1.0);
  vec3 col = colorama(lum);

  // Analog film grain
  float grain = (hashGrain(gl_FragCoord.xy + fract(u_time) * 17.0) - 0.5) * 0.055;
  col = clamp(col + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const ChromaShaderCanvas = forwardRef<HTMLCanvasElement, ChromaShaderCanvasProps>(
  function ChromaShaderCanvas({ provider, paused = false, className = "" }, ref) {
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
      let startTime = performance.now();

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
    }, [provider, paused]);

    if (webglFailed) {
      return (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#E25436_0%,#6B2C1B_42%,#141416_90%)] ${className}`}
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
