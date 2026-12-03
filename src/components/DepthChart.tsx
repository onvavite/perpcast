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
  const pad = { l: 36, r: 10, t: 10, b: 22 };
  const xs = points.map((p) => p.x);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const xSpan = xMax - xMin || 1;

  const sx = (x: number) => pad.l + ((x - xMin) / xSpan) * (width - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - y) * (height - pad.t - pad.b);

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
    .join(" ");

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label="Market depth chart"
    >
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
            fontFamily="monospace"
          >
            {Math.round(t * 100)}¢
          </text>
        </g>
      ))}
      {/* current price marker */}
      <line
        x1={pad.l}
        x2={width - pad.r}
        y1={sy(currentPrice)}
        y2={sy(currentPrice)}
        stroke="#4f7cff"
        strokeWidth="1"
        strokeDasharray="4 3"
      />
      <text
        x={width - pad.r}
        y={sy(currentPrice) - 4}
        textAnchor="end"
        fontSize="9"
        fill="#4f7cff"
        fontFamily="monospace"
      >
        {Math.round(currentPrice * 100)}¢
      </text>
      {/* curve */}
      <path d={path} fill="none" stroke="#16c784" strokeWidth="2" />
      {/* current position dot */}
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
        fontFamily="monospace"
      >
        {Math.round(xMin)} net YES
      </text>
      <text
        x={width - pad.r}
        y={height - 6}
        textAnchor="end"
        fontSize="9"
        fill="#8b93a7"
        fontFamily="monospace"
      >
        {Math.round(xMax)} net YES
      </text>
    </svg>
  );
}
