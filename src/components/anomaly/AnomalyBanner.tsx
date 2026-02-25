import type { Anomaly } from '../../types'
import { formatPct } from '../../utils/formatting'

interface Props {
  anomalies: Anomaly[]
}

export function AnomalyBanner({ anomalies }: Props) {
  if (anomalies.length === 0) return null

  return (
    <div className="bg-red-950 border-b border-critical px-6 py-2.5 flex items-center gap-6 flex-wrap">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-critical text-white text-xs font-bold">!</span>
        <span className="text-critical font-semibold text-sm">ANOMALY DETECTED</span>
      </div>
      {anomalies.map(a => (
        <div key={a.processor} className="flex items-center gap-4 text-sm">
          <span className="text-primary font-medium">{a.processor}</span>
          <span className="text-muted">|</span>
          <span className="text-primary">
            Auth rate: <span className="text-critical font-semibold">{formatPct(a.currentRate)}</span>
            <span className="text-muted ml-1">(baseline {formatPct(a.baselineRate)})</span>
          </span>
          <span className="text-muted">|</span>
          <span className="text-critical font-semibold">−{a.dropPp.toFixed(1)}pp</span>
          <span className="text-muted">|</span>
          <span className="text-muted">Since <span className="text-primary">{a.startLabel}</span> UTC</span>
        </div>
      ))}
    </div>
  )
}
