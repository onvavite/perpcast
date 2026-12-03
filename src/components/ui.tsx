import type { ReactNode } from "react";
import { formatUsd } from "@/lib/markets";
import type { PriceStatus } from "@/lib/usePrices";
import { formatClock } from "@/lib/usePrices";

/** Panel card — the single panel level (never cards inside cards). */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`rounded-xl border border-border bg-panel ${className}`}>{children}</div>;
}

type BadgeVariant = "live" | "up" | "down" | "warn" | "seed" | "neutral" | "accent";

const badgeStyles: Record<BadgeVariant, string> = {
  live: "border-up/40 bg-up/10 text-up",
  up: "border-up/40 bg-up/10 text-up",
  down: "border-down/40 bg-down/10 text-down",
  warn: "border-warn/40 bg-warn-soft text-warn",
  seed: "border-border bg-panel2 text-muted",
  neutral: "border-border bg-panel2 text-muted",
  accent: "border-accent/40 bg-accent-soft text-accent",
};

export function Badge({
  variant = "neutral",
  children,
  title,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span className={`badge ${badgeStyles[variant]}`} title={title}>
      {children}
    </span>
  );
}

/** Pulsing green dot for LIVE. */
export function LiveDot({ className = "" }: { className?: string }) {
  return (
    <span className={`live-dot inline-block h-2 w-2 rounded-full bg-up ${className}`} aria-hidden="true" />
  );
}

/** Shimmer skeleton block — loading state, never a fake number. */
export function Skeleton({
  className = "h-5 w-16",
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return <span className={`skeleton ${className}`} role="status" aria-label={label} />;
}

/**
 * A price that follows DESIGN.md §5:
 * loading → skeleton · live → bold price · stale → dimmed price + * ·
 * offline → "—". Never $0.00.
 */
export function PriceValue({
  value,
  status,
  digits = 2,
  className = "",
  skeletonClassName = "h-5 w-20",
}: {
  value: number | null;
  status: PriceStatus;
  digits?: number;
  className?: string;
  skeletonClassName?: string;
}) {
  if (status === "loading" || (status === "offline" && value === null)) {
    if (status === "loading") {
      return <Skeleton className={skeletonClassName} />;
    }
    return <span className={`font-mono text-muted ${className}`}>—</span>;
  }
  if (value === null) {
    return <span className={`font-mono text-muted ${className}`}>—</span>;
  }
  return (
    <span
      className={`font-mono tabular-nums ${status === "stale" ? "text-muted opacity-70" : "text-slate-100"} ${className}`}
    >
      {formatUsd(value, digits)}
      {status === "stale" ? "*" : ""}
    </span>
  );
}

/** Feed status badge: LIVE / LAST KNOWN · time / OFFLINE / SYNC… */
export function FeedBadge({
  status,
  lastUpdatedAt,
  compact = false,
}: {
  status: PriceStatus;
  lastUpdatedAt?: number;
  compact?: boolean;
}) {
  if (status === "loading") {
    return (
      <Badge variant="neutral" title="Connecting to the price feed">
        <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-muted" />
        SYNC…
      </Badge>
    );
  }
  if (status === "live") {
    return (
      <Badge variant="live" title="Live price feed">
        <LiveDot className="h-1.5 w-1.5" />
        LIVE
      </Badge>
    );
  }
  if (status === "stale") {
    return (
      <Badge
        variant="warn"
        title={`Last known prices — feed unreachable, last update ${lastUpdatedAt ? formatClock(lastUpdatedAt) : "unknown"}`}
      >
        LAST KNOWN{!compact && lastUpdatedAt ? ` · ${formatClock(lastUpdatedAt)}` : ""}
      </Badge>
    );
  }
  return (
    <Badge variant="warn" title="Price feed unreachable — no usable quote">
      OFFLINE{!compact && lastUpdatedAt ? ` · ${formatClock(lastUpdatedAt)}` : ""}
    </Badge>
  );
}

/** YES/NO probability bar — the data, not decoration. */
export function ProbabilityBar({
  yes,
  showLabels = true,
  className = "",
}: {
  yes: number; // 0..1
  showLabels?: boolean;
  className?: string;
}) {
  const yesPct = Math.max(0, Math.min(1, yes));
  return (
    <div className={className}>
      <div
        className="flex h-3.5 w-full overflow-hidden rounded-full bg-down/25"
        role="img"
        aria-label={`YES ${(yesPct * 100).toFixed(1)} percent, NO ${((1 - yesPct) * 100).toFixed(1)} percent`}
      >
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#16c784,#0e9f6e)] transition-[width] duration-200 ease-out"
          style={{ width: `${yesPct * 100}%` }}
        />
      </div>
      {showLabels && (
        <div className="mt-1.5 flex items-center justify-between font-mono text-xs font-semibold">
          <span className="text-up">YES {Math.round(yesPct * 1000) / 10}¢</span>
          <span className="text-down">NO {Math.round((1 - yesPct) * 1000) / 10}¢</span>
        </div>
      )}
    </div>
  );
}

/** Label + big mono value + optional sub-line (portfolio stats). */
export function Stat({
  label,
  value,
  sub,
  tone = "text",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "text" | "up" | "down" | "muted";
}) {
  const tones = { text: "text-white", up: "text-up", down: "text-down", muted: "text-muted" };
  return (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-muted">{sub}</div>}
    </div>
  );
}
