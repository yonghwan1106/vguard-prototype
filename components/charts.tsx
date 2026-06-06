// 경량 SVG 차트 (외부 의존성 없음) — 서버/클라이언트 공용
import React from "react";

const fmt = (n: number) => n.toLocaleString("ko-KR");

/** 라인 차트: 연도별 추이 */
export function LineChart({
  points,
  height = 200,
  color = "#059669",
  fill = "rgba(5,150,105,0.10)",
  yLabel,
}: {
  points: { label: string; value: number }[];
  height?: number;
  color?: string;
  fill?: string;
  yLabel?: (v: number) => string;
}) {
  const w = 520;
  const pad = { l: 48, r: 16, t: 16, b: 28 };
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals) * 0.96;
  const max = Math.max(...vals) * 1.02;
  const x = (i: number) => pad.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - ((v - min) / (max - min || 1)) * ih;
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const area = `${pad.l},${pad.t + ih} ${line} ${pad.l + iw},${pad.t + ih}`;
  const ticks = [min, (min + max) / 2, max];
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto" role="img">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={pad.l + iw} y1={y(t)} y2={y(t)} stroke="#e5e7eb" strokeWidth={1} />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill="#6b7280">
            {yLabel ? yLabel(t) : fmt(Math.round(t))}
          </text>
        </g>
      ))}
      <polygon points={area} fill={fill} />
      <polyline points={line} fill="none" stroke={color} strokeWidth={2.5} />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={3.5} fill={color} />
          <text x={x(i)} y={height - 8} textAnchor="middle" fontSize={10} fill="#6b7280">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** 가로 막대 랭킹 */
export function RankBars({
  rows,
  color = "#0d9488",
  unit = "%",
}: {
  rows: { label: string; value: number; sub?: string }[];
  color?: string;
  unit?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 text-xs">
          <div className="w-20 shrink-0 text-right text-zinc-600">{r.label}</div>
          <div className="flex-1 bg-zinc-100 rounded h-5 overflow-hidden">
            <div
              className="h-full rounded flex items-center justify-end pr-2 text-[10px] text-white font-medium"
              style={{ width: `${(r.value / max) * 100}%`, background: color, minWidth: 36 }}
            >
              {r.value.toFixed(1)}
              {unit}
            </div>
          </div>
          {r.sub && <div className="w-16 shrink-0 text-zinc-400">{r.sub}</div>}
        </div>
      ))}
    </div>
  );
}

/** 가로 스택 막대 (등급 분포 등) */
export function StackedBar({
  segments,
  height = 28,
}: {
  segments: { label: string; value: number; color: string }[];
  height?: number;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  return (
    <div>
      <div className="flex w-full rounded overflow-hidden" style={{ height }}>
        {segments.map((s) => (
          <div
            key={s.label}
            className="flex items-center justify-center text-[10px] text-white font-medium"
            style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
            title={`${s.label} ${((s.value / total) * 100).toFixed(1)}%`}
          >
            {(s.value / total) * 100 >= 8 ? `${((s.value / total) * 100).toFixed(0)}%` : ""}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[11px] text-zinc-600">
        {segments.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label} {((s.value / total) * 100).toFixed(1)}%
          </span>
        ))}
      </div>
    </div>
  );
}

/** 도넛(단일 비율 강조) */
export function Donut({ value, label, color = "#059669" }: { value: number; label: string; color?: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const off = c * (1 - value);
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 140 140" className="w-32 h-32">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#eef2f1" strokeWidth="14" />
        <circle
          cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={off} transform="rotate(-90 70 70)"
        />
        <text x="70" y="66" textAnchor="middle" fontSize="26" fontWeight="700" fill="#111827">
          {(value * 100).toFixed(0)}%
        </text>
        <text x="70" y="88" textAnchor="middle" fontSize="11" fill="#6b7280">
          {label}
        </text>
      </svg>
    </div>
  );
}

export { fmt };
