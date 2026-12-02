/** Gráficos SVG ligeros, sin librerías: área para tendencias y barras para conteos por mes. */

type Point = { label: string; value: number }

const WIDTH = 600
const HEIGHT = 180
const PAD_X = 8
const PAD_TOP = 16
const PAD_BOTTOM = 8

function scale(points: Point[]) {
  const max = Math.max(...points.map((point) => point.value), 1)
  const step = points.length > 1 ? (WIDTH - PAD_X * 2) / (points.length - 1) : 0
  return points.map((point, index) => ({
    x: PAD_X + index * step,
    y: PAD_TOP + (1 - point.value / max) * (HEIGHT - PAD_TOP - PAD_BOTTOM),
  }))
}

function Labels({ points }: { points: Point[] }) {
  return (
    <div className="mt-2 flex justify-between px-1 text-[11px] font-medium text-slate-400">
      {points.map((point) => (
        <span key={point.label}>{point.label}</span>
      ))}
    </div>
  )
}

export function AreaChart({ points, label, format }: { points: Point[]; label: string; format: (value: number) => string }) {
  const coords = scale(points)
  const line = coords.map((c, index) => `${index === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ')
  const area = `${line} L${coords.at(-1)?.x ?? 0},${HEIGHT} L${coords[0]?.x ?? 0},${HEIGHT} Z`

  return (
    <figure>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-44 w-full" preserveAspectRatio="none" role="img" aria-label={label}>
        <defs>
          <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line key={ratio} x1="0" x2={WIDTH} y1={HEIGHT * ratio} y2={HEIGHT * ratio} stroke="#eef0f3" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {coords.map((c, index) => (
          <circle key={points[index].label} cx={c.x} cy={c.y} r="3.5" fill="white" stroke="var(--color-brand)" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{`${points[index].label}: ${format(points[index].value)}`}</title>
          </circle>
        ))}
      </svg>
      <Labels points={points} />
    </figure>
  )
}

export function BarChart({ points, label }: { points: Point[]; label: string }) {
  const max = Math.max(...points.map((point) => point.value), 1)
  return (
    <figure aria-label={label}>
      <div className="flex h-44 items-end justify-between gap-3 px-1">
        {points.map((point) => (
          <div key={point.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-xs font-semibold text-slate-700">{point.value}</span>
            <div
              className="w-full max-w-9 rounded-t-lg bg-brand/85"
              style={{ height: `${Math.max((point.value / max) * 100, point.value ? 4 : 1.5)}%` }}
              title={`${point.label}: ${point.value}`}
            />
          </div>
        ))}
      </div>
      <Labels points={points} />
    </figure>
  )
}
