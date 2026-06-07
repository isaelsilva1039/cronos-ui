"use client";

import { useId } from "react";

/** Gráfico de área (série temporal). values em horas. */
export function AreaChart({ data }: { data: { label: string; value: number }[] }) {
  const gid = useId();
  const W = 640;
  const H = 200;
  const pad = 28;
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length;
  const x = (i: number) => (n <= 1 ? pad : pad + (i * (W - pad * 2)) / (n - 1));
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);

  if (!n) return <Empty />;

  const linePts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const areaPts = `${pad},${H - pad} ${linePts} ${x(n - 1)},${H - pad}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={pad} x2={W - pad} y1={y(max * g)} y2={y(max * g)} stroke="hsl(var(--border))" strokeWidth="1" />
      ))}
      <polygon points={areaPts} fill={`url(#${gid})`} />
      <polyline points={linePts} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={i} cx={x(i)} cy={y(d.value)} r="3" fill="hsl(var(--primary))" />
      ))}
      {data.map((d, i) =>
        n <= 14 || i % Math.ceil(n / 10) === 0 ? (
          <text key={`l${i}`} x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[9px]">
            {d.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/** Donut com duas fatias (ex.: faturável x não faturável). */
export function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { value: number; color: string }[];
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 60;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="18" />
        {total > 0 &&
          segments.map((s, i) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={i}
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth="18"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="absolute flex flex-col items-center">
        {centerValue && <span className="text-xl font-bold">{centerValue}</span>}
        {centerLabel && <span className="text-xs text-muted-foreground">{centerLabel}</span>}
      </div>
    </div>
  );
}

/** Lista de barras horizontais. */
export function BarList({
  items,
}: {
  items: { label: string; value: string; pct: number; color?: string }[];
}) {
  if (!items.length) return <Empty />;
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="truncate font-medium">{it.label}</span>
            <span className="ml-2 shrink-0 text-muted-foreground">{it.value}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(2, it.pct)}%`, backgroundColor: it.color ?? "hsl(var(--primary))" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty() {
  return (
    <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
      Sem dados no período.
    </div>
  );
}
