export type ProcessorId = 'PayGate' | 'NilePayments' | 'GlobalPay' | 'ArabTech'
export type CountryCode = 'EG' | 'MA' | 'AE' | 'SA'
export type PaymentMethod = 'card_visa' | 'card_mastercard' | 'mada' | 'meeza' | 'fawry' | 'apple_pay'
export type OutcomeStatus = 'approved' | 'issuer_declined' | 'processor_error' | 'network_timeout'

export interface Transaction {
  id: string
  timestamp: string
  processor: ProcessorId
  country: CountryCode
  payment_method: PaymentMethod
  outcome: OutcomeStatus
  error_code: string | null
  amount_usd: number
  response_time_ms: number
  is_retry: boolean
}

export interface ProcessorBucketStats {
  authRate: number
  approved: number
  total: number
  issuerDeclines: number
  processorErrors: number
  networkTimeouts: number
}

export interface BucketData {
  bucketStart: Date
  label: string
  minuteBucket: number
  overall: number | null
  byProcessor: Record<ProcessorId, ProcessorBucketStats | null>
  totalVolume: number
}

export interface Anomaly {
  processor: ProcessorId
  startBucket: Date
  startLabel: string
  baselineRate: number
  currentRate: number
  dropPp: number
}

export interface DrillDownData {
  processor: ProcessorId
  overallAuthRate: number
  totalTransactions: number
  failureByCategory: {
    issuerDeclines: number
    processorErrors: number
    networkTimeouts: number
    approved: number
  }
  errorCodes: Array<{
    code: string
    count: number
    pct: number
    category: 'PROCESSOR ERRORS' | 'ISSUER DECLINES' | 'NETWORK ISSUES'
  }>
  byCountry: Array<{
    country: CountryCode
    authRate: number
    total: number
  }>
  byPaymentMethod: Array<{
    method: PaymentMethod
    authRate: number
    total: number
  }>
}

export interface DashboardFilters {
  countries: CountryCode[]
  paymentMethods: PaymentMethod[]
}
