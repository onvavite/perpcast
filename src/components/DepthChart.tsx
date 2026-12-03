"use client";

interface DepthChartProps {
  /** Points from lmsr.depthCurve: x = net YES shares, y = YES price. */
  points: { x: number; y: number }[];
  /** Current YES price for the marker line. */
  currentPrice: number;
  currentQYes: number;
  width?: number;
  height?: number;
}

export default function DepthChart({
  points,
  currentPrice,
  currentQYes,
  width = 560,
  height = 200,
}: DepthChartProps) {
  const pad = { l: 36, r: 10, t: 12, b: 22 };
  const xs = points.map((p) => p.x);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const xSpan = xMax - xMin || 1;

  const sx = (x: number) => pad.l + ((x - xMin) / xSpan) * (width - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - y) * (height - pad.t - pad.b);

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
    .join(" ");
  // Area fill under the curve, down to the 0¢ baseline.
  const area = `${path} L${sx(xMax).toFixed(1)},${sy(0).toFixed(1)} L${sx(xMin).toFixed(1)},${sy(0).toFixed(1)} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label="Market depth chart"
    >
      <defs>
        <linearGradient id="depth-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f7cff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#4f7cff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="depth-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#16c784" />
          <stop offset="100%" stopColor="#4f7cff" />
        </linearGradient>
      </defs>
      {/* gridlines */}
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.l}
            x2={width - pad.r}
            y1={sy(t)}
            y2={sy(t)}
            stroke="#1c2330"
            strokeWidth="1"
          />
          <text
            x={pad.l - 6}
            y={sy(t) + 3}
            textAnchor="end"
            fontSize="9"
            fill="#8b93a7"
            fontFamily="JetBrains Mono, monospace"
          >
            {Math.round(t * 100)}¢
          </text>
        </g>
      ))}
      {/* area + curve */}
      <path d={area} fill="url(#depth-area)" />
      <path
        d={path}
        fill="none"
        stroke="url(#depth-line)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* current price marker */}
      <line
        x1={pad.l}
        x2={width - pad.r}
        y1={sy(currentPrice)}
        y2={sy(currentPrice)}
        stroke="#4f7cff"
        strokeWidth="1"
        strokeDasharray="4 3"
        opacity="0.8"
      />
      <text
        x={width - pad.r}
        y={sy(currentPrice) - 5}
        textAnchor="end"
        fontSize="9"
        fontWeight="700"
        fill="#4f7cff"
        fontFamily="JetBrains Mono, monospace"
      >
        {Math.round(currentPrice * 100)}¢
      </text>
      {/* current position dot with halo */}
      <circle
        cx={sx(currentQYes)}
        cy={sy(currentPrice)}
        r="9"
        fill="#4f7cff"
        opacity="0.25"
      />
      <circle
        cx={sx(currentQYes)}
        cy={sy(currentPrice)}
        r="4"
        fill="#4f7cff"
        stroke="#07090f"
        strokeWidth="2"
      />
      {/* x labels */}
      <text
        x={pad.l}
        y={height - 6}
        fontSize="9"
        fill="#8b93a7"
        fontFamily="JetBrains Mono, monospace"
      >
        {Math.round(xMin)} net YES
      </text>
      <text
        x={width - pad.r}
        y={height - 6}
        textAnchor="end"
        fontSize="9"
        fill="#8b93a7"
        fontFamily="JetBrains Mono, monospace"
      >
        {Math.round(xMax)} net YES
      </text>
    </svg>
  );
}
