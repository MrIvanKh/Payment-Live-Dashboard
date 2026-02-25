import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

type ProcessorId = 'PayGate' | 'NilePayments' | 'GlobalPay' | 'ArabTech'
type CountryCode = 'EG' | 'MA' | 'AE' | 'SA'
type PaymentMethod = 'card_visa' | 'card_mastercard' | 'mada' | 'meeza' | 'fawry' | 'apple_pay'
type OutcomeStatus = 'approved' | 'issuer_declined' | 'processor_error' | 'network_timeout'

interface Transaction {
  id: string; timestamp: string; processor: ProcessorId; country: CountryCode
  payment_method: PaymentMethod; outcome: OutcomeStatus; error_code: string | null
  amount_usd: number; response_time_ms: number; is_retry: boolean
}

// Seeded LCG for reproducibility
let seed = 42
function rand(): number { seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 0xffffffff }
function pick<T>(arr: T[]): T { return arr[Math.floor(rand() * arr.length)] }
function randInt(min: number, max: number): number { return Math.floor(rand() * (max - min + 1)) + min }
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

const BASE_TIME = new Date('2025-01-15T10:00:00Z').getTime()
const BUCKET_MS = 5 * 60 * 1000
const TOTAL_BUCKETS = 72

const COUNTRY_DIST: Record<ProcessorId, { country: CountryCode; weight: number }[]> = {
  PayGate:      [{ country: 'EG', weight: 35 }, { country: 'MA', weight: 20 }, { country: 'AE', weight: 25 }, { country: 'SA', weight: 20 }],
  NilePayments: [{ country: 'EG', weight: 45 }, { country: 'MA', weight: 30 }, { country: 'AE', weight: 10 }, { country: 'SA', weight: 15 }],
  GlobalPay:    [{ country: 'EG', weight: 20 }, { country: 'MA', weight: 20 }, { country: 'AE', weight: 35 }, { country: 'SA', weight: 25 }],
  ArabTech:     [{ country: 'EG', weight: 50 }, { country: 'MA', weight: 0  }, { country: 'AE', weight: 25 }, { country: 'SA', weight: 25 }],
}

function pickWeighted<T>(items: { country: T; weight: number }[]): T {
  const active = items.filter(i => i.weight > 0)
  const total = active.reduce((s, i) => s + i.weight, 0)
  let r = rand() * total
  for (const item of active) { r -= item.weight; if (r <= 0) return item.country }
  return active[active.length - 1].country
}

function getPaymentMethod(country: CountryCode): PaymentMethod {
  if (country === 'EG') {
    const m: PaymentMethod[] = ['card_visa', 'card_mastercard', 'meeza', 'fawry']
    const w = [30, 25, 25, 20]
    let r = rand() * 100, c = 0
    for (let i = 0; i < m.length; i++) { c += w[i]; if (r <= c) return m[i] }
    return 'card_visa'
  } else if (country === 'SA') {
    const m: PaymentMethod[] = ['card_visa', 'card_mastercard', 'mada', 'apple_pay']
    const w = [25, 25, 30, 20]
    let r = rand() * 100, c = 0
    for (let i = 0; i < m.length; i++) { c += w[i]; if (r <= c) return m[i] }
    return 'card_visa'
  } else if (country === 'AE') {
    const m: PaymentMethod[] = ['card_visa', 'card_mastercard', 'apple_pay']
    const w = [40, 35, 25]
    let r = rand() * 100, c = 0
    for (let i = 0; i < m.length; i++) { c += w[i]; if (r <= c) return m[i] }
    return 'card_visa'
  }
  return pick(['card_visa', 'card_mastercard'])
}

// Error codes: clean separation
// NilePayments degraded processor_errors → ONLY processor_timeout / configuration_error
// All other processor_errors → gateway_unreachable (no contamination)
function getErrorCode(outcome: OutcomeStatus, processor: ProcessorId, isNileDegraded: boolean): string | null {
  if (outcome === 'approved') return null
  if (outcome === 'processor_error') {
    if (processor === 'NilePayments' && isNileDegraded) return rand() < 0.65 ? 'processor_timeout' : 'configuration_error'
    return 'gateway_unreachable'
  }
  if (outcome === 'network_timeout') {
    if (processor === 'NilePayments' && isNileDegraded) return pick(['connection_timeout', 'ssl_handshake_timeout', 'read_timeout'])
    return pick(['connection_timeout', 'read_timeout'])
  }
  if (outcome === 'issuer_declined') return pick(['insufficient_funds', 'card_blocked', 'invalid_card', 'suspected_fraud', 'do_not_honor'])
  return null
}

// NilePayments degradation curve
const NILE_SEGMENTS = [
  { start: 0,  end: 36, rate: 0.78 },
  { start: 36, end: 42, rate: 0.72 },
  { start: 42, end: 48, rate: 0.58 },
  { start: 48, end: 60, rate: 0.48 },
  { start: 60, end: 72, rate: 0.42 },
]
function getNileRate(b: number) { for (const s of NILE_SEGMENTS) if (b >= s.start && b < s.end) return s.rate; return 0.42 }

// ── Bresenham approved-count allocator ────────────────────────────────────────
// Guarantees the aggregate approved/total ≈ targetRate across a segment,
// even with tiny bucket sizes (3–10 txns), eliminating per-bucket rounding errors.
function bresenham(txCounts: number[], targetRate: number): number[] {
  let cumExp = 0, cumApp = 0
  return txCounts.map(n => {
    cumExp += n * targetRate
    const a = Math.min(n, Math.max(0, Math.round(cumExp - cumApp)))
    cumApp += a
    return a
  })
}

// ── Pre-compute NilePayments bucket sizes ─────────────────────────────────────
// Volume: 450 txns → ~6.25/bucket (enough for MIN_TXN=3, good signal quality)
const NILE_TARGET = 450
const nileBucketSizes: number[] = []
for (let b = 0; b < TOTAL_BUCKETS; b++) {
  nileBucketSizes.push(Math.max(4, Math.round(NILE_TARGET / TOTAL_BUCKETS + (rand() - 0.5) * 2)))
}

// Apply Bresenham per rate segment
const nileApprovedCounts: number[] = new Array(TOTAL_BUCKETS).fill(0)
for (const seg of NILE_SEGMENTS) {
  const sizes = nileBucketSizes.slice(seg.start, seg.end)
  const approved = bresenham(sizes, seg.rate)
  for (let i = 0; i < approved.length; i++) nileApprovedCounts[seg.start + i] = approved[i]
}

// ── Pre-compute stable processor bucket sizes (Bresenham = no false positives) ─
const STABLE_CONFIGS: Record<string, { target: number; rate: number }> = {
  PayGate:  { target: 600, rate: 0.78 },
  GlobalPay: { target: 200, rate: 0.75 },
  ArabTech: { target: 60,  rate: 0.72 },
}

const stableBucketSizes: Record<string, number[]> = {}
const stableApprovedCounts: Record<string, number[]> = {}

for (const [proc, cfg] of Object.entries(STABLE_CONFIGS)) {
  const sizes: number[] = []
  for (let b = 0; b < TOTAL_BUCKETS; b++) {
    sizes.push(Math.max(1, Math.round(cfg.target / TOTAL_BUCKETS + (rand() - 0.5) * 2)))
  }
  stableBucketSizes[proc] = sizes
  stableApprovedCounts[proc] = bresenham(sizes, cfg.rate)
}

// ── Generate transactions ─────────────────────────────────────────────────────
const transactions: Transaction[] = []
let txId = 1

function makeTxn(proc: ProcessorId, bucket: number, outcome: OutcomeStatus): Transaction {
  const ts = new Date(BASE_TIME + bucket * BUCKET_MS + Math.floor(rand() * BUCKET_MS)).toISOString()
  const country = pickWeighted(COUNTRY_DIST[proc])
  const pm = getPaymentMethod(country)
  const isNileDegraded = proc === 'NilePayments' && bucket >= 36
  const ec = getErrorCode(outcome, proc, isNileDegraded)
  const rt = outcome === 'approved' ? randInt(150, 800) : outcome === 'network_timeout' ? randInt(3000, 8000) : randInt(100, 500)
  return {
    id: `txn_${String(txId++).padStart(6, '0')}`,
    timestamp: ts, processor: proc, country, payment_method: pm,
    outcome, error_code: ec, amount_usd: randInt(10, 500), response_time_ms: rt, is_retry: rand() < 0.05,
  }
}

// Stable processors
for (const [proc, cfg] of Object.entries(STABLE_CONFIGS)) {
  for (let b = 0; b < TOTAL_BUCKETS; b++) {
    const txCount = stableBucketSizes[proc][b]
    const approved = stableApprovedCounts[proc][b]
    const failed = txCount - approved

    // Stable failure mix: 75% issuer, 15% proc error, 10% network
    const issuer = Math.round(failed * 0.75)
    const procErr = Math.round(failed * 0.15)
    const netT = Math.max(0, failed - issuer - procErr)

    const outcomes: OutcomeStatus[] = [
      ...Array(approved).fill('approved' as OutcomeStatus),
      ...Array(Math.max(0, issuer)).fill('issuer_declined' as OutcomeStatus),
      ...Array(Math.max(0, procErr)).fill('processor_error' as OutcomeStatus),
      ...Array(Math.max(0, netT)).fill('network_timeout' as OutcomeStatus),
    ]
    shuffle(outcomes).forEach(o => transactions.push(makeTxn(proc as ProcessorId, b, o)))
  }
}

// NilePayments — degradation with deterministic failure mix
for (let b = 0; b < TOTAL_BUCKETS; b++) {
  const txCount = nileBucketSizes[b]
  const approved = nileApprovedCounts[b]
  const failed = txCount - approved
  const isNileDegraded = b >= 36

  // Healthy: issuer 80%, proc 15%, net 5% of failures
  // Degraded: PROC ERRORS DOMINATE — proc 65%, issuer 20%, net 15%
  // Using Math.floor for issuer during degradation ensures proc > issuer even with small counts
  let issuer: number, procErr: number, netT: number
  if (!isNileDegraded) {
    issuer = Math.round(failed * 0.80)
    procErr = Math.round(failed * 0.15)
    netT = Math.max(0, failed - issuer - procErr)
  } else {
    // Use floor for issuer so processor errors always dominate
    issuer = Math.floor(failed * 0.20)
    procErr = Math.max(0, failed - issuer - Math.floor(failed * 0.15))  // bulk goes to proc
    netT = Math.max(0, failed - issuer - procErr)
  }

  const outcomes: OutcomeStatus[] = [
    ...Array(approved).fill('approved' as OutcomeStatus),
    ...Array(Math.max(0, issuer)).fill('issuer_declined' as OutcomeStatus),
    ...Array(Math.max(0, procErr)).fill('processor_error' as OutcomeStatus),
    ...Array(Math.max(0, netT)).fill('network_timeout' as OutcomeStatus),
  ]
  shuffle(outcomes).forEach(o => transactions.push(makeTxn('NilePayments', b, o)))
}

// ── Write ─────────────────────────────────────────────────────────────────────
const outDir = join(__dirname, '..', 'src', 'data')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'transactions.ts'),
  `// Auto-generated by scripts/generate-data.ts — DO NOT EDIT\n// @ts-nocheck\nimport type { Transaction } from '../types'\n\nexport const transactions: Transaction[] = ${JSON.stringify(transactions, null, 2)}\n`
)
console.log(`Generated ${transactions.length} transactions`)

// ── Verification ──────────────────────────────────────────────────────────────
const MIN_TXN = 3

console.log('\n── NilePayments Auth Rate Verification ──')
const phases = [
  { label: 'Healthy  (0–35)', range: [0, 36],  target: '75–82%', ok: (r: number) => r >= 75 && r <= 82 },
  { label: 'Warning  (36–41)', range: [36, 42], target: '~72%',   ok: (r: number) => r >= 68 && r <= 76 },
  { label: 'Active   (42–47)', range: [42, 48], target: '~58%',   ok: (r: number) => r >= 52 && r <= 65 },
  { label: 'Severe   (48–59)', range: [48, 60], target: '~48%',   ok: (r: number) => r >= 42 && r <= 55 },
  { label: 'Critical (60–71)', range: [60, 72], target: '40–50%', ok: (r: number) => r >= 38 && r <= 50 },
]
for (const ph of phases) {
  const rates: number[] = []
  for (let b = ph.range[0]; b < ph.range[1]; b++) {
    const bt = transactions.filter(t => {
      const ms = new Date(t.timestamp).getTime()
      return t.processor === 'NilePayments' && ms >= BASE_TIME + b * BUCKET_MS && ms < BASE_TIME + (b + 1) * BUCKET_MS
    })
    if (bt.length >= MIN_TXN) rates.push(bt.filter(t => t.outcome === 'approved').length / bt.length * 100)
  }
  const avg = rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : 0
  console.log(`${ph.label}: ${avg.toFixed(1)}%   target ${ph.target}   ${ph.ok(avg) ? '✓' : '✗'}  (${rates.length} valid buckets)`)
}

// Degradation failure mix
const degradedNile = transactions.filter(t => {
  const b = Math.floor((new Date(t.timestamp).getTime() - BASE_TIME) / BUCKET_MS)
  return t.processor === 'NilePayments' && b >= 36
})
const dFailed = degradedNile.filter(t => t.outcome !== 'approved')
const dProcErr = degradedNile.filter(t => t.outcome === 'processor_error').length
const dIssuer = degradedNile.filter(t => t.outcome === 'issuer_declined').length
const dTCodes = degradedNile.filter(t => t.error_code === 'processor_timeout' || t.error_code === 'configuration_error').length
const tcPct = dFailed.length > 0 ? dTCodes / dFailed.length * 100 : 0

console.log('\n── Degradation Failure Mix ──')
console.log(`Processor errors: ${dProcErr}   Issuer declines: ${dIssuer}   proc > issuer: ${dProcErr > dIssuer ? '✓ PASS' : '✗ FAIL'}`)
console.log(`processor_timeout + configuration_error: ${tcPct.toFixed(1)}% of failures   (target ≥60%)   ${tcPct >= 60 ? '✓ PASS' : '✗ FAIL'}`)

// Full period NilePayments failure mix
const allNile = transactions.filter(t => t.processor === 'NilePayments' && t.outcome !== 'approved')
const allProcErr = allNile.filter(t => t.outcome === 'processor_error').length
const allIssuer = allNile.filter(t => t.outcome === 'issuer_declined').length
console.log('\n── Full Period NilePayments Failures ──')
console.log(`Processor errors: ${allProcErr}   Issuer declines: ${allIssuer}   proc > issuer: ${allProcErr > allIssuer ? '✓ PASS (diagnosis correct)' : '✗ FAIL (diagnosis wrong)'}`)

// Healthy period error codes
const healthyNileFailed = transactions.filter(t => {
  const b = Math.floor((new Date(t.timestamp).getTime() - BASE_TIME) / BUCKET_MS)
  return t.processor === 'NilePayments' && b < 36 && t.outcome !== 'approved'
})
const hTC = healthyNileFailed.filter(t => t.error_code === 'processor_timeout' || t.error_code === 'configuration_error').length
const hPct = healthyNileFailed.length > 0 ? hTC / healthyNileFailed.length * 100 : 0
console.log(`Healthy period timeout/config: ${hPct.toFixed(1)}% of failures   (target <5%)   ${hPct < 5 ? '✓ PASS' : '✗ FAIL'}`)

// Payment method constraints
const m1 = transactions.filter(t => (t.payment_method === 'meeza' || t.payment_method === 'fawry') && t.country !== 'EG').length
const m2 = transactions.filter(t => t.payment_method === 'mada' && t.country !== 'SA').length
const m3 = transactions.filter(t => t.payment_method === 'apple_pay' && t.country !== 'AE' && t.country !== 'SA').length
console.log(`\n── Payment Method Constraints ──`)
console.log(`meeza/fawry non-EG: ${m1} ${m1===0?'✓':'✗'}   mada non-SA: ${m2} ${m2===0?'✓':'✗'}   apple_pay violation: ${m3} ${m3===0?'✓':'✗'}`)

// Volume distribution
const total = transactions.length
console.log('\n── Volume ──')
for (const p of ['PayGate', 'NilePayments', 'GlobalPay', 'ArabTech']) {
  const c = transactions.filter(t => t.processor === p).length
  console.log(`${p}: ${c} (${(c / total * 100).toFixed(1)}%)`)
}

// Simulate anomaly detection
console.log('\n── Anomaly Detection Simulation ──')
for (const proc of ['PayGate', 'NilePayments', 'GlobalPay', 'ArabTech']) {
  const bucketRates: { rate: number | null; n: number }[] = []
  for (let b = 0; b < TOTAL_BUCKETS; b++) {
    const bt = transactions.filter(t => {
      const ms = new Date(t.timestamp).getTime()
      return t.processor === proc && ms >= BASE_TIME + b * BUCKET_MS && ms < BASE_TIME + (b + 1) * BUCKET_MS
    })
    bucketRates.push({ rate: bt.length > 0 ? bt.filter(t => t.outcome === 'approved').length / bt.length * 100 : null, n: bt.length })
  }
  const baseline = bucketRates.slice(0, 36).filter(b => b.n >= MIN_TXN && b.rate !== null)
  const baselineAvg = baseline.length > 0 ? baseline.reduce((s, b) => s + (b.rate ?? 0), 0) / baseline.length : null
  let found: number | null = null
  for (let i = 0; i <= 33; i++) {
    const w = bucketRates.slice(36 + i, 39 + i).filter(b => b.n >= MIN_TXN && b.rate !== null)
    if (w.length < 3) continue
    const mean = w.reduce((s, b) => s + (b.rate ?? 0), 0) / 3
    if (baselineAvg && mean < baselineAvg - 15) { found = 36 + i; break }
  }
  console.log(`${proc}: baseline=${baselineAvg?.toFixed(1) ?? 'n/a'}%   anomaly=${found !== null ? `bucket ${found}` : 'none'}   ${found !== null ? (proc === 'NilePayments' ? '✓ CORRECT' : '✗ FALSE POSITIVE') : (proc === 'NilePayments' ? '✗ MISSED' : '✓ OK')}`)
}
