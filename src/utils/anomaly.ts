import type { BucketData, Anomaly, ProcessorId } from '../types'
import { PROCESSOR_IDS } from '../constants'

const BASELINE_BUCKETS = 36   // first 36 = hours 0–3
const EVAL_BUCKETS_START = 36 // evaluate from bucket 36 onwards
const THRESHOLD_PP = 15       // 15 percentage points below baseline
const MIN_TXN = 3             // minimum transactions per bucket to count
const CONSECUTIVE = 3         // consecutive buckets needed to trigger

export function detectAnomalies(buckets: BucketData[]): Anomaly[] {
  const anomalies: Anomaly[] = []

  for (const processorId of PROCESSOR_IDS) {
    // Compute baseline from first BASELINE_BUCKETS
    const baselineBuckets = buckets
      .slice(0, BASELINE_BUCKETS)
      .map(b => b.byProcessor[processorId])
      .filter((s): s is NonNullable<typeof s> => s !== null && s.total >= MIN_TXN)

    if (baselineBuckets.length < 5) continue // not enough baseline data

    const baseline =
      baselineBuckets.reduce((sum, s) => sum + s.authRate, 0) / baselineBuckets.length

    // Scan evaluation window with rolling 3-bucket window
    let anomalyStart: Date | null = null
    let anomalyLabel: string | null = null

    const evalBuckets = buckets.slice(EVAL_BUCKETS_START)

    for (let i = 0; i <= evalBuckets.length - CONSECUTIVE; i++) {
      const window = evalBuckets.slice(i, i + CONSECUTIVE)
      const validStats = window
        .map(b => b.byProcessor[processorId])
        .filter((s): s is NonNullable<typeof s> => s !== null && s.total >= MIN_TXN)

      if (validStats.length < CONSECUTIVE) continue

      const windowMean = validStats.reduce((sum, s) => sum + s.authRate, 0) / validStats.length

      if (windowMean < baseline - THRESHOLD_PP) {
        anomalyStart = window[0].bucketStart
        anomalyLabel = window[0].label
        break
      }
    }

    if (anomalyStart !== null && anomalyLabel !== null) {
      // Current rate = mean of last 6 buckets
      const last6 = buckets.slice(-6)
        .map(b => b.byProcessor[processorId])
        .filter((s): s is NonNullable<typeof s> => s !== null && s.total >= MIN_TXN)

      const currentRate = last6.length > 0
        ? last6.reduce((sum, s) => sum + s.authRate, 0) / last6.length
        : baseline - THRESHOLD_PP // fallback

      anomalies.push({
        processor: processorId,
        startBucket: anomalyStart,
        startLabel: anomalyLabel,
        baselineRate: baseline,
        currentRate,
        dropPp: baseline - currentRate,
      })
    }
  }

  return anomalies
}
