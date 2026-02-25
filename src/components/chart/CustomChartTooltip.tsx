import { formatPct } from '../../utils/formatting'

interface TooltipPayloadItem {
  dataKey: string
  value: number | null
  color: string
  name: string
}

interface Props {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}

export function CustomChartTooltip({ active, payload, label }: Props) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="bg-card border border-subtle rounded-lg p-3 shadow-xl text-xs min-w-[160px]">
      <p className="text-muted mb-2 font-mono">{label} UTC</p>
      {payload.map(item => {
        if (item.value === null || item.value === undefined) return null
        return (
          <div key={item.dataKey} className="flex items-center justify-between gap-4 mb-1">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-muted">{item.name}</span>
            </div>
            <span className="font-medium" style={{ color: item.value < 65 ? '#ef4444' : item.color }}>
              {formatPct(item.value)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
