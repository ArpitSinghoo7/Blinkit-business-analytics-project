"use client";

import { useState } from "react";

// Blinkit brand-ish palette (yellow + green + accents)
export const PALETTE = [
  "#0C831F", "#F8CB46", "#2563EB", "#EC4899", "#F97316",
  "#8B5CF6", "#06B6D4", "#EF4444", "#10B981", "#6366F1",
];

type Datum = { label: string; value: number };

// ---------------------------------------------------------------------------
// Vertical bar chart (CSS based, responsive)
// ---------------------------------------------------------------------------
export function BarChart({
  data,
  color = "#0C831F",
  format = (n: number) => n.toLocaleString(),
  height = 240,
}: {
  data: Datum[];
  color?: string;
  format?: (n: number) => string;
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
          <div className="relative flex w-full flex-1 items-end justify-center">
            {hover === i && (
              <div className="absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-lg">
                {d.label}: {format(d.value)}
              </div>
            )}
            <div
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              className="w-full max-w-[42px] rounded-t-md transition-all duration-300 hover:opacity-80"
              style={{
                height: `${Math.max((d.value / max) * 100, 2)}%`,
                backgroundColor: color,
              }}
            />
          </div>
          <span className="truncate text-[10px] text-slate-500" style={{ maxWidth: 60 }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Line / area chart (SVG)
// ---------------------------------------------------------------------------
export function LineChart({
  data,
  color = "#0C831F",
  format = (n: number) => n.toLocaleString(),
  height = 260,
}: {
  data: Datum[];
  color?: string;
  format?: (n: number) => string;
  height?: number;
}) {
  const W = 640;
  const H = 260;
  const pad = { l: 8, r: 8, t: 20, b: 28 };
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const range = max - min || 1;
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const x = (i: number) =>
    pad.l + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.t + innerH - ((v - min) / range) * innerH;
  const line = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const area = `${pad.l},${pad.t + innerH} ${line} ${pad.l + innerW},${pad.t + innerH}`;
  const [hover, setHover] = useState<number | null>(null);
  const gid = `grad-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
        <line
          key={i}
          x1={pad.l}
          x2={W - pad.r}
          y1={pad.t + innerH * t}
          y2={pad.t + innerH * t}
          stroke="#e2e8f0"
          strokeWidth="1"
        />
      ))}
      <polygon points={area} fill={`url(#${gid})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r={hover === i ? 5 : 3.5} fill={color} stroke="#fff" strokeWidth="1.5" />
          <rect
            x={x(i) - innerW / (data.length * 2)}
            y={pad.t}
            width={innerW / data.length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
          <text x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-500" fontSize="11">
            {d.label}
          </text>
          {hover === i && (
            <g>
              <rect x={x(i) - 42} y={y(d.value) - 34} width="84" height="22" rx="4" fill="#0f172a" />
              <text x={x(i)} y={y(d.value) - 19} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">
                {format(d.value)}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Horizontal bar (for rankings)
// ---------------------------------------------------------------------------
export function HBar({
  data,
  format = (n: number) => n.toLocaleString(),
  colorByIndex = false,
  color = "#0C831F",
}: {
  data: Datum[];
  format?: (n: number) => string;
  colorByIndex?: boolean;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex flex-col gap-2.5">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-xs text-slate-600" title={d.label}>
            {d.label}
          </span>
          <div className="h-5 flex-1 overflow-hidden rounded bg-slate-100">
            <div
              className="flex h-full items-center justify-end rounded pr-2 text-[10px] font-semibold text-white transition-all duration-500"
              style={{
                width: `${Math.max((d.value / max) * 100, 6)}%`,
                backgroundColor: colorByIndex ? PALETTE[i % PALETTE.length] : color,
              }}
            >
              {format(d.value)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Donut chart (SVG)
// ---------------------------------------------------------------------------
export function Donut({
  data,
  format = (n: number) => n.toLocaleString(),
  centerLabel,
}: {
  data: Datum[];
  format?: (n: number) => string;
  centerLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const [hover, setHover] = useState<number | null>(null);
  let acc = 0;
  const R = 60;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
      <div className="relative">
        <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90">
          {data.map((d, i) => {
            const frac = d.value / total;
            const dash = frac * C;
            const el = (
              <circle
                key={i}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth={hover === i ? 24 : 18}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-acc}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                style={{ transition: "stroke-width 0.2s" }}
              />
            );
            acc += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex rotate-0 flex-col items-center justify-center text-center">
          <span className="text-lg font-bold text-slate-800">
            {hover !== null ? format(data[hover].value) : centerLabel ?? format(total)}
          </span>
          <span className="max-w-[80px] truncate text-[10px] text-slate-500">
            {hover !== null ? data[hover].label : "Total"}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        {data.map((d, i) => (
          <div
            key={i}
            className="flex items-center gap-2 text-xs"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
            <span className="text-slate-600">{d.label}</span>
            <span className="ml-auto font-semibold text-slate-800">
              {((d.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
