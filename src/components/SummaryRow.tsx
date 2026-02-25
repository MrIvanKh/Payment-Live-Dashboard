import type { BucketData, Anomaly } from '../types'
import { formatPct } from '../utils/formatting'

interface Props {
  buckets: BucketData[]
  anomalies: Anomaly[]
}

export function SummaryRow({ buckets, anomalies }: Props) {
  // Overall auth rate (all time)
  const validBuckets = buckets.filter(b => b.overall !== null)
  const overallAuthRate = validBuckets.length > 0
    ? validBuckets.reduce((s, b) => s + (b.overall ?? 0), 0) / validBuckets.length
    : null

  const totalVolume = buckets.reduce((s, b) => s + b.totalVolume, 0)

  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="bg-card rounded-lg border border-subtle p-4">
        <div className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Overall Auth Rate</div>
        <div className="text-3xl font-bold text-primary">{formatPct(overallAuthRate)}</div>
        <div className="text-muted text-xs mt-1">6-hour window average</div>
      </div>
      <div className="bg-card rounded-lg border border-subtle p-4">
        <div className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Total Volume</div>
        <div className="text-3xl font-bold text-primary">{totalVolume.toLocaleString()}</div>
        <div className="text-muted text-xs mt-1">Transactions processed</div>
      </div>
      <div className="bg-card rounded-lg border border-subtle p-4">
        <div className="text-muted text-xs font-medium uppercase tracking-wider mb-1">Active Anomalies</div>
        <div className={`text-3xl font-bold ${anomalies.length > 0 ? 'text-critical' : 'text-healthy'}`}>
          {anomalies.length}
        </div>
        <div className="text-muted text-xs mt-1">
          {anomalies.length > 0
            ? anomalies.map(a => a.processor).join(', ')
            : 'All processors nominal'}
        </div>
      </div>
    </div>
  )
}
