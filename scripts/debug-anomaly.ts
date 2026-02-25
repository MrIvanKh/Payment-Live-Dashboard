import { transactions } from '../src/data/transactions.js'

const BASE_TIME = new Date('2025-01-15T10:00:00Z').getTime()
const BUCKET_MS = 5 * 60 * 1000
const PROCESSORS = ['PayGate', 'NilePayments', 'GlobalPay', 'ArabTech'] as const

for (const proc of PROCESSORS) {
  const buckets: { rate: number | null; n: number }[] = []
  for (let b = 0; b < 72; b++) {
    const bTxns = transactions.filter(t => {
      const ms = new Date(t.timestamp).getTime()
      return t.processor === proc && ms >= BASE_TIME + b * BUCKET_MS && ms < BASE_TIME + (b + 1) * BUCKET_MS
    })
    buckets.push({ rate: bTxns.length > 0 ? bTxns.filter(t => t.outcome === 'approved').length / bTxns.length * 100 : null, n: bTxns.length })
  }

  const MIN_TXN = 5
  const baseline = buckets.slice(0, 36).filter(b => b.n >= MIN_TXN && b.rate !== null)
  const baselineRate = baseline.length > 0 ? baseline.reduce((s, b) => s + (b.rate ?? 0), 0) / baseline.length : null

  const eval36 = buckets.slice(36)
  let found: { bucket: number; mean: number; drop: number } | null = null
  for (let i = 0; i <= eval36.length - 3; i++) {
    const w = eval36.slice(i, i + 3).filter(b => b.n >= MIN_TXN && b.rate !== null)
    if (w.length < 3) continue
    const mean = w.reduce((s, b) => s + (b.rate ?? 0), 0) / 3
    if (baselineRate && mean < baselineRate - 15) {
      found = { bucket: 36 + i, mean, drop: baselineRate - mean }
      break
    }
  }

  // Low-data buckets in eval window
  const lowData = eval36.filter(b => b.n < MIN_TXN).length
  const validEval = eval36.filter(b => b.n >= MIN_TXN && b.rate !== null).length

  console.log(`\n${proc}:`)
  console.log(`  Baseline buckets ≥${MIN_TXN}txn: ${baseline.length}/36, avg rate: ${baselineRate?.toFixed(1) ?? 'n/a'}%`)
  console.log(`  Eval window valid buckets: ${validEval}/36, low-data (excluded): ${lowData}`)
  console.log(`  Anomaly: ${found ? `bucket ${found.bucket}, mean ${found.mean.toFixed(1)}%, drop ${found.drop.toFixed(1)}pp` : 'none'}`)

  // Show bucket sizes
  const sizes = buckets.map(b => b.n)
  console.log(`  Bucket size range: min=${Math.min(...sizes)}, max=${Math.max(...sizes)}, avg=${(sizes.reduce((a,b)=>a+b,0)/sizes.length).toFixed(1)}`)
}
