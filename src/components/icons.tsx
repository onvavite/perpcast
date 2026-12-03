/**
 * PerpCast icon set — the 14 Lucide-style 24×24 stroke icons from the
 * designer pack (~/workspace/refontes/perpcast-assets/icons/), inlined as
 * React components so they inherit `currentColor`. No emoji anywhere.
 */

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 16, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function IconClock(p: IconProps) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7 v5 l3.5 2" />
    </svg>
  );
}

export function IconCreate(p: IconProps) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8 v8" />
      <path d="M8 12 h8" />
      <path d="M18.5 3.5 l.7 1.8 1.8 .7 -1.8 .7 -.7 1.8 -.7 -1.8 -1.8 -.7 1.8 -.7 Z" strokeWidth={1.4} />
    </svg>
  );
}

export function IconHedge(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M12 22 s8 -3.5 8 -10 V5 l-8 -3 -8 3 v7 c0 6.5 8 10 8 10 Z" />
      <path d="M7 12 h6 M13 9.5 L15.5 12 L13 14.5" />
      <path d="M17 16 h-6 M11 13.5 L8.5 16 L11 18.5" />
    </svg>
  );
}

export function IconLive(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M22 12 h-3 l-2.5 -7 L13 19 L10.5 12 H7 L4.5 15 H2" />
      <circle cx="12" cy="12" r="10" strokeOpacity={0.25} />
    </svg>
  );
}

export function IconLong(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M7 17 L17 7" />
      <path d="M8 7 h9 v9" />
    </svg>
  );
}

export function IconMarkets(p: IconProps) {
  return (
    <svg {...base(p)}>
      <line x1="6" y1="4" x2="6" y2="9" />
      <line x1="6" y1="15" x2="6" y2="20" />
      <rect x="4" y="9" width="4" height="6" rx="1" />
      <line x1="12" y1="3" x2="12" y2="7" />
      <line x1="12" y1="13" x2="12" y2="21" />
      <rect x="10" y="7" width="4" height="6" rx="1" />
      <line x1="18" y1="6" x2="18" y2="10" />
      <line x1="18" y1="16" x2="18" y2="19" />
      <rect x="16" y="10" width="4" height="6" rx="1" />
    </svg>
  );
}

export function IconNo(p: IconProps) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9 L15 15 M15 9 L9 15" />
    </svg>
  );
}

export function IconPerps(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M3 17 L9 11 L13 14 L21 6" />
      <path d="M15 6 H21 V12" />
      <path d="M13 21 L14.5 17.5 L17.5 17.5 L15.5 15 L16.5 12.5 L13.5 14 L13 11 L12 14 L9 14.5 L11.5 16.5 L11 19.5 Z" strokeWidth={1.6} />
    </svg>
  );
}

export function IconPortfolio(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M21 12 V7 H5 a2 2 0 0 1 0 -4 h14 v4" />
      <path d="M3 5 v14 a2 2 0 0 0 2 2 h16 v-5" />
      <path d="M18 12 a2 2 0 0 0 0 4 h4 v-4 Z" />
    </svg>
  );
}

export function IconRules(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M12 3 v18" />
      <path d="M5 21 h14" />
      <path d="M3 7 h18" />
      <path d="M6 7 l-2.5 6 a2.8 2.8 0 0 0 5 0 Z" />
      <path d="M18 7 l-2.5 6 a2.8 2.8 0 0 0 5 0 Z" />
      <path d="M8.5 7 h7" />
    </svg>
  );
}

export function IconShort(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M7 7 L17 17" />
      <path d="M16 7 h1 v9 h-9" />
    </svg>
  );
}

export function IconYes(p: IconProps) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5 L11 15.5 L16.5 9" />
    </svg>
  );
}

export function IconWallet(p: IconProps) {
  return <IconPortfolio {...p} />;
}

export function IconArrowUpRight(p: IconProps) {
  return (
    <svg {...base(p)}>
      <path d="M7 17 L17 7" />
      <path d="M8 7 h9 v9" />
    </svg>
  );
}
