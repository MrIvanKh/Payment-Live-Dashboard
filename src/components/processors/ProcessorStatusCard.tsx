import { clsx } from 'clsx'
import type { ProcessorId, BucketData, Anomaly } from '../../types'
import { PROCESSOR_COLORS } from '../../constants'
import { formatPct, getStatusLabel } from '../../utils/formatting'
import { AnomalyBadge } from '../anomaly/AnomalyBadge'

interface Props {
  processor: ProcessorId
  buckets: BucketData[]
  anomaly: Anomaly | undefined
  selected: boolean
  onClick: () => void
}

export function ProcessorStatusCard({ processor, buckets, anomaly, selected, onClick }: Props) {
  const color = PROCESSOR_COLORS[processor]

  // Current rate = last bucket with data
  const lastBucketWithData = [...buckets].reverse().find(b => b.byProcessor[processor] !== null)
  const currentStats = lastBucketWithData?.byProcessor[processor] ?? null
  const currentRate = currentStats?.authRate ?? null

  // Volume share
  const totalAll = buckets.reduce((s, b) => s + b.totalVolume, 0)
  const totalProc = buckets.reduce((s, b) => s + (b.byProcessor[processor]?.total ?? 0), 0)
  const volumePct = totalAll > 0 ? (totalProc / totalAll) * 100 : 0

  const status = getStatusLabel(currentRate)

  return (
    <button
      onClick={onClick}
      className={clsx(
        'bg-card rounded-lg p-4 text-left border transition-all cursor-pointer',
        selected ? 'border-blue-500 ring-1 ring-blue-500/50' : 'border-subtle hover:border-primary/30'
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-primary font-medium text-sm">{processor}</span>
        </div>
        <AnomalyBadge status={status} />
      </div>

      <div className="mb-3">
        <div className="text-2xl font-bold" style={{ color: anomaly ? '#ef4444' : color }}>
          {currentRate !== null ? `${currentRate.toFixed(1)}%` : '—'}
        </div>
        <div className="text-muted text-xs mt-0.5">Auth Rate (current)</div>
      </div>

      <div className="flex justify-between text-xs text-muted">
        <span>Volume: <span className="text-primary">{volumePct.toFixed(0)}%</span></span>
        <span>Txns: <span className="text-primary">{totalProc.toLocaleString()}</span></span>
      </div>

      {anomaly && (
        <div className="mt-2 text-xs text-critical border-t border-critical/20 pt-2">
          ↓{anomaly.dropPp.toFixed(1)}pp from baseline since {anomaly.startLabel}
        </div>
      )}
    </button>
  )
}
