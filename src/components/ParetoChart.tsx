"use client";

interface ParetoItem {
  name: string;
  count: number;
}

export default function ParetoChart({ data }: { data: ParetoItem[] }) {
  if (data.length === 0) {
    return <p className="text-mpi-ash text-sm py-8 text-center">Belum ada data masalah.</p>;
  }

  const sorted = [...data].sort((a, b) => b.count - a.count);
  const total = sorted.reduce((s, d) => s + d.count, 0);
  let cum = 0;
  const cumulative = sorted.map((d) => {
    cum += d.count;
    return (cum / total) * 100;
  });

  const width = Math.max(560, sorted.length * 90);
  const height = 340;
  const padding = { top: 20, right: 50, bottom: 70, left: 44 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const maxCount = Math.max(...sorted.map((d) => d.count));
  const barW = (chartW / sorted.length) * 0.55;
  const slot = chartW / sorted.length;

  function barX(i: number) {
    return padding.left + i * slot + (slot - barW) / 2;
  }
  function barY(count: number) {
    return padding.top + chartH - (count / maxCount) * chartH;
  }
  function lineY(pct: number) {
    return padding.top + chartH - (pct / 100) * chartH;
  }
  function pointX(i: number) {
    return padding.left + i * slot + slot / 2;
  }

  const linePoints = cumulative.map((pct, i) => `${pointX(i)},${lineY(pct)}`).join(" ");

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="min-w-full">
        {/* gridlines */}
        {[0, 25, 50, 75, 100].map((pct) => (
          <line
            key={pct}
            x1={padding.left}
            x2={width - padding.right}
            y1={lineY(pct)}
            y2={lineY(pct)}
            stroke="#E2E2E0"
            strokeWidth={1}
          />
        ))}

        {/* bars */}
        {sorted.map((d, i) => {
          const isTop5 = i < 5;
          return (
            <g key={d.name}>
              <rect
                x={barX(i)}
                y={barY(d.count)}
                width={barW}
                height={padding.top + chartH - barY(d.count)}
                fill={isTop5 ? "#C41E2A" : "#C6C6C2"}
                rx={2}
              />
              <text
                x={pointX(i)}
                y={barY(d.count) - 6}
                textAnchor="middle"
                fontSize={11}
                fill="#1C1C1E"
                fontFamily="var(--font-mono)"
              >
                {d.count}
              </text>
              <text
                x={pointX(i)}
                y={height - padding.bottom + 16}
                textAnchor="end"
                fontSize={10}
                fill="#6B6B67"
                transform={`rotate(-35, ${pointX(i)}, ${height - padding.bottom + 16})`}
              >
                {d.name.length > 18 ? d.name.slice(0, 16) + "…" : d.name}
              </text>
            </g>
          );
        })}

        {/* cumulative line */}
        <polyline points={linePoints} fill="none" stroke="#B45309" strokeWidth={2} />
        {cumulative.map((pct, i) => (
          <circle key={i} cx={pointX(i)} cy={lineY(pct)} r={3.5} fill="#B45309" />
        ))}

        {/* 80% reference line */}
        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={lineY(80)}
          y2={lineY(80)}
          stroke="#B45309"
          strokeDasharray="4 4"
          strokeWidth={1}
          opacity={0.6}
        />
        <text x={width - padding.right + 4} y={lineY(80) + 3} fontSize={9} fill="#B45309">
          80%
        </text>

        {/* axis */}
        <line x1={padding.left} x2={padding.left} y1={padding.top} y2={padding.top + chartH} stroke="#B4B4B0" />
        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={padding.top + chartH}
          y2={padding.top + chartH}
          stroke="#B4B4B0"
        />
      </svg>
      <p className="label-tag mt-2">
        Batang merah = Top 5 Issue prioritas &middot; Garis oranye = persentase kumulatif
      </p>
    </div>
  );
}
