import type { ProcessorId, BucketData, Anomaly } from '../../types'
import { PROCESSOR_IDS } from '../../constants'
import { ProcessorStatusCard } from './ProcessorStatusCard'

interface Props {
  buckets: BucketData[]
  anomalies: Anomaly[]
  selectedProcessor: ProcessorId | null
  onSelectProcessor: (p: ProcessorId | null) => void
}

export function ProcessorHealthGrid({ buckets, anomalies, selectedProcessor, onSelectProcessor }: Props) {
  return (
    <div className="grid grid-cols-4 gap-3">
      {PROCESSOR_IDS.map(pid => (
        <ProcessorStatusCard
          key={pid}
          processor={pid}
          buckets={buckets}
          anomaly={anomalies.find(a => a.processor === pid)}
          selected={selectedProcessor === pid}
          onClick={() => onSelectProcessor(selectedProcessor === pid ? null : pid)}
        />
      ))}
    </div>
  )
}
