import { useState, useMemo } from 'react'
import type { ProcessorId, CountryCode, PaymentMethod, DashboardFilters } from '../types'
import { transactions } from '../data/transactions'
import { filterTransactions, buildTimeBuckets, buildDrillDownData } from '../utils/aggregation'
import { detectAnomalies } from '../utils/anomaly'

export function useDashboardState() {
  const [filters, setFilters] = useState<DashboardFilters>({
    countries: [],
    paymentMethods: [],
  })
  const [selectedProcessor, setSelectedProcessor] = useState<ProcessorId | null>(null)

  const filteredTxns = useMemo(
    () => filterTransactions(transactions, filters),
    [filters]
  )

  const buckets = useMemo(
    () => buildTimeBuckets(filteredTxns),
    [filteredTxns]
  )

  const anomalies = useMemo(
    () => detectAnomalies(buckets),
    [buckets]
  )

  const drillDownData = useMemo(
    () => selectedProcessor ? buildDrillDownData(filteredTxns, selectedProcessor) : null,
    [filteredTxns, selectedProcessor]
  )

  function toggleCountry(country: CountryCode) {
    setFilters(f => ({
      ...f,
      countries: f.countries.includes(country)
        ? f.countries.filter(c => c !== country)
        : [...f.countries, country],
    }))
  }

  function togglePaymentMethod(method: PaymentMethod) {
    setFilters(f => ({
      ...f,
      paymentMethods: f.paymentMethods.includes(method)
        ? f.paymentMethods.filter(m => m !== method)
        : [...f.paymentMethods, method],
    }))
  }

  function clearFilters() {
    setFilters({ countries: [], paymentMethods: [] })
  }

  return {
    filters,
    toggleCountry,
    togglePaymentMethod,
    clearFilters,
    selectedProcessor,
    setSelectedProcessor,
    filteredTxns,
    buckets,
    anomalies,
    drillDownData,
  }
}
