"use client";

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="aiw-logo-ring" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="50%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#FB7185" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="#121216" stroke="url(#aiw-logo-ring)" strokeWidth="2.2" />
      {/* Interlocking A + W waveform monogram */}
      <path
        d="M8.5 24.5L13.2 11.5L17.8 24.5M10.4 20H16M19.5 11.5L22.2 24.5L25 16L27.5 24.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <BrandMark size={30} />
      {!compact && (
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-bold tracking-[-0.03em] text-white">
            AI-Wrapped
          </span>
          <span className="hidden sm:inline font-mono text-[10px] tracking-widest text-zinc-500">
            2026
          </span>
        </span>
      )}
    </span>
  );
}
