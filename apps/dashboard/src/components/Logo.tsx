import React from "react";

export function ReproBugLogo({ showText = true, size = 28 }: { showText?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brLogoGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#brLogoGrad)" />
        {/* Bug shell */}
        <rect x="20" y="18" width="24" height="30" rx="12" fill="#0B1120" fillOpacity="0.92" />
        {/* Antennae & legs */}
        <path d="M25 18L21 12M39 18L43 12" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 29H13M20 39H14M44 29H51M44 39H50" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
        {/* Replay play triangle inside bug body */}
        <path d="M29 26.5L39.5 33L29 39.5V26.5Z" fill="#A78BFA" />
      </svg>
      {showText && (
        <span className="text-lg font-bold tracking-tight">
          Repro<span className="text-violet-400">Bug</span>
        </span>
      )}
    </span>
  );
}
