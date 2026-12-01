"use client";

// Lightweight, dependency-free charts built with divs/SVG.

export function BarChart({
  data,
  height = 180,
  color = "var(--clay-brown)",
  valueFormat,
}: {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  valueFormat?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d) => {
        const h = Math.round((d.value / max) * (height - 32));
        return (
          <div key={d.label} className="flex-1 flex flex-col items-center justify-end gap-2 group">
            <div className="relative w-full flex justify-center">
              <div
                className="w-full max-w-[42px] rounded-t-lg transition-all group-hover:opacity-80"
                style={{ height: Math.max(4, h), background: color, minHeight: 4 }}
                title={valueFormat ? valueFormat(d.value) : String(d.value)}
              />
              {valueFormat && (
                <span className="absolute -top-6 text-[10px] font-semibold text-[var(--earth-dark)] opacity-0 group-hover:opacity-100 whitespace-nowrap">
                  {valueFormat(d.value)}
                </span>
              )}
            </div>
            <span className="text-[10px] text-[var(--stone-gray)] truncate w-full text-center">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Donut({
  segments,
  size = 160,
  thickness = 22,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-6">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(0,0,0,0.05)"
          strokeWidth={thickness}
        />
        {segments.map((seg) => {
          const length = (seg.value / total) * circumference;
          const dash = `${length} ${circumference - length}`;
          const el = (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
            />
          );
          offset += length;
          return el;
        })}
      </svg>
      <div className="flex flex-col items-center justify-center" style={{ width: size * 0.6 }}>
        {centerValue && (
          <span className="text-2xl font-bold text-[var(--earth-dark)]">{centerValue}</span>
        )}
        {centerLabel && (
          <span className="text-xs text-[var(--stone-gray)]">{centerLabel}</span>
        )}
      </div>
    </div>
  );
}

export function ChartLegend({
  items,
}: {
  items: { label: string; color: string; value?: string }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-2 text-sm">
          <span className="w-3 h-3 rounded-sm" style={{ background: i.color }} />
          <span className="text-[var(--stone-gray)] flex-1">{i.label}</span>
          {i.value && (
            <span className="font-semibold text-[var(--earth-dark)]">{i.value}</span>
          )}
        </div>
      ))}
    </div>
  );
}