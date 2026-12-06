export interface ChartData {
  title: string
  series: [string, string]
  unit?: string
  rows: [string, number, number][]
}

// Grouped bar chart for Writing Task 1. Two series: Glow (first) and Ultraviolet (second).
export function BarChart({ data }: { data: ChartData }) {
  const W = 360, H = 200, pad = 34, bw = 18
  const top = Math.max(...data.rows.flatMap(([, a, b]) => [a, b]))
  const stepV = top > 30 ? 20 : top > 12 ? 5 : 2
  const max = Math.ceil(top / stepV) * stepV
  const ticks = Array.from({ length: max / stepV + 1 }, (_, i) => i * stepV)
  const step = (W - pad - 10) / data.rows.length
  const [s1, s2] = data.series
  return (
    <figure className="panel p-3 mt-3">
      <figcaption className="text-xs font-semibold text-center mb-1">{data.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 30}`} className="w-full h-auto" role="img" aria-label={data.rows.map(([m, a, b]) => `${m}: ${a} in ${s1}, ${b} in ${s2}`).join('; ')}>
        {ticks.map((v) => {
          const y = H - (v / max) * (H - 10)
          return (
            <g key={v}>
              <line x1={pad} x2={W - 4} y1={y} y2={y} stroke="var(--color-line)" />
              <text x={pad - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--color-muted)">{v}</text>
            </g>
          )
        })}
        {data.rows.map(([m, a, b], i) => {
          const x = pad + 10 + i * step
          const ha = (a / max) * (H - 10), hb = (b / max) * (H - 10)
          return (
            <g key={m}>
              <rect x={x} y={H - ha} width={bw} height={ha} fill="#A594FF" rx="3" />
              <rect x={x + bw + 3} y={H - hb} width={bw} height={hb} fill="#5B3DF5" rx="3" />
              <text x={x + bw + 1} y={H + 16} textAnchor="middle" fontSize={m.length > 9 ? 8.5 : 10} fill="var(--color-ink)">{m}</text>
            </g>
          )
        })}
      </svg>
      <div className="flex justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-glow" /> {s1}</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-ultraviolet" /> {s2}</span>
        {data.unit && <span className="text-muted">({data.unit})</span>}
      </div>
    </figure>
  )
}

export const chartText = (d: ChartData) =>
  `\n\nChart data (${d.title}${d.unit ? ', ' + d.unit : ''}): ` + d.rows.map(([m, a, b]) => `${m} ${d.series[0]}=${a}, ${d.series[1]}=${b}`).join('; ')
