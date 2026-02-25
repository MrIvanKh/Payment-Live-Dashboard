import type {
  Transaction, BucketData, ProcessorBucketStats, ProcessorId, DashboardFilters, DrillDownData,
  CountryCode, PaymentMethod
} from '../types'
import { PROCESSOR_IDS, BUCKET_SIZE_MINUTES, TOTAL_BUCKETS } from '../constants'
import { formatTime } from './formatting'

// Base time — must match generate-data.ts
const BASE_TIME = new Date('2025-01-15T10:00:00Z').getTime()
const BUCKET_MS = BUCKET_SIZE_MINUTES * 60 * 1000

export function filterTransactions(transactions: Transaction[], filters: DashboardFilters): Transaction[] {
  return transactions.filter(t => {
    if (filters.countries.length > 0 && !filters.countries.includes(t.country)) return false
    if (filters.paymentMethods.length > 0 && !filters.paymentMethods.includes(t.payment_method)) return false
    return true
  })
}

function getBucketIndex(timestamp: string): number {
  const ms = new Date(timestamp).getTime()
  return Math.floor((ms - BASE_TIME) / BUCKET_MS)
}

export function buildTimeBuckets(transactions: Transaction[]): BucketData[] {
  const buckets: BucketData[] = []

  for (let b = 0; b < TOTAL_BUCKETS; b++) {
    const bucketStart = new Date(BASE_TIME + b * BUCKET_MS)
    const label = formatTime(bucketStart)

    // Initialize per-processor accumulator
    const procAccum: Record<ProcessorId, {
      approved: number; total: number; issuerDeclines: number; processorErrors: number; networkTimeouts: number
    }> = {
      PayGate: { approved: 0, total: 0, issuerDeclines: 0, processorErrors: 0, networkTimeouts: 0 },
      NilePayments: { approved: 0, total: 0, issuerDeclines: 0, processorErrors: 0, networkTimeouts: 0 },
      GlobalPay: { approved: 0, total: 0, issuerDeclines: 0, processorErrors: 0, networkTimeouts: 0 },
      ArabTech: { approved: 0, total: 0, issuerDeclines: 0, processorErrors: 0, networkTimeouts: 0 },
    }

    let overallApproved = 0
    let overallTotal = 0

    for (const txn of transactions) {
      if (getBucketIndex(txn.timestamp) !== b) continue
      const p = procAccum[txn.processor]
      p.total++
      overallTotal++
      if (txn.outcome === 'approved') { p.approved++; overallApproved++ }
      else if (txn.outcome === 'issuer_declined') p.issuerDeclines++
      else if (txn.outcome === 'processor_error') p.processorErrors++
      else if (txn.outcome === 'network_timeout') p.networkTimeouts++
    }

    const byProcessor: Record<ProcessorId, ProcessorBucketStats | null> = {
      PayGate: null, NilePayments: null, GlobalPay: null, ArabTech: null,
    }

    for (const pid of PROCESSOR_IDS) {
      const acc = procAccum[pid]
      if (acc.total === 0) {
        byProcessor[pid] = null
      } else {
        byProcessor[pid] = {
          authRate: (acc.approved / acc.total) * 100,
          approved: acc.approved,
          total: acc.total,
          issuerDeclines: acc.issuerDeclines,
          processorErrors: acc.processorErrors,
          networkTimeouts: acc.networkTimeouts,
        }
      }
    }

    buckets.push({
      bucketStart,
      label,
      minuteBucket: b,
      overall: overallTotal > 0 ? (overallApproved / overallTotal) * 100 : null,
      byProcessor,
      totalVolume: overallTotal,
    })
  }

  return buckets
}

export function buildDrillDownData(transactions: Transaction[], processor: ProcessorId): DrillDownData {
  const procTxns = transactions.filter(t => t.processor === processor)

  const total = procTxns.length
  const approved = procTxns.filter(t => t.outcome === 'approved').length
  const issuerDeclines = procTxns.filter(t => t.outcome === 'issuer_declined').length
  const processorErrors = procTxns.filter(t => t.outcome === 'processor_error').length
  const networkTimeouts = procTxns.filter(t => t.outcome === 'network_timeout').length

  // Error code frequency
  const codeCount: Record<string, { count: number; outcome: string }> = {}
  for (const txn of procTxns) {
    if (txn.error_code) {
      if (!codeCount[txn.error_code]) codeCount[txn.error_code] = { count: 0, outcome: txn.outcome }
      codeCount[txn.error_code].count++
    }
  }

  const errorCodeCategory = (outcome: string): 'PROCESSOR ERRORS' | 'ISSUER DECLINES' | 'NETWORK ISSUES' => {
    if (outcome === 'processor_error') return 'PROCESSOR ERRORS'
    if (outcome === 'network_timeout') return 'NETWORK ISSUES'
    return 'ISSUER DECLINES'
  }

  const errorCodes = Object.entries(codeCount)
    .map(([code, { count, outcome }]) => ({
      code,
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
      category: errorCodeCategory(outcome) as 'PROCESSOR ERRORS' | 'ISSUER DECLINES' | 'NETWORK ISSUES',
    }))
    .sort((a, b) => b.count - a.count)

  // Country breakdown
  const countryMap: Record<string, { approved: number; total: number }> = {}
  for (const txn of procTxns) {
    if (!countryMap[txn.country]) countryMap[txn.country] = { approved: 0, total: 0 }
    countryMap[txn.country].total++
    if (txn.outcome === 'approved') countryMap[txn.country].approved++
  }
  const byCountry = Object.entries(countryMap)
    .map(([country, { approved, total }]) => ({
      country: country as CountryCode,
      authRate: (approved / total) * 100,
      total,
    }))
    .sort((a, b) => b.authRate - a.authRate)

  // Payment method breakdown
  const methodMap: Record<string, { approved: number; total: number }> = {}
  for (const txn of procTxns) {
    if (!methodMap[txn.payment_method]) methodMap[txn.payment_method] = { approved: 0, total: 0 }
    methodMap[txn.payment_method].total++
    if (txn.outcome === 'approved') methodMap[txn.payment_method].approved++
  }
  const byPaymentMethod = Object.entries(methodMap)
    .map(([method, { approved, total }]) => ({
      method: method as PaymentMethod,
      authRate: (approved / total) * 100,
      total,
    }))
    .sort((a, b) => b.authRate - a.authRate)

  return {
    processor,
    overallAuthRate: total > 0 ? (approved / total) * 100 : 0,
    totalTransactions: total,
    failureByCategory: { issuerDeclines, processorErrors, networkTimeouts, approved },
    errorCodes,
    byCountry,
    byPaymentMethod,
  }
}
