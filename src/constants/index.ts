import type { ProcessorId, CountryCode, PaymentMethod } from '../types'

export const PROCESSOR_COLORS: Record<ProcessorId, string> = {
  PayGate: '#3b82f6',
  NilePayments: '#8b5cf6',
  GlobalPay: '#14b8a6',
  ArabTech: '#f97316',
}

export const PROCESSOR_IDS: ProcessorId[] = ['PayGate', 'NilePayments', 'GlobalPay', 'ArabTech']

export const COUNTRY_LABELS: Record<CountryCode, string> = {
  EG: '🇪🇬 Egypt',
  MA: '🇲🇦 Morocco',
  AE: '🇦🇪 UAE',
  SA: '🇸🇦 Saudi Arabia',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card_visa: 'Visa',
  card_mastercard: 'Mastercard',
  mada: 'Mada',
  meeza: 'Meeza',
  fawry: 'Fawry',
  apple_pay: 'Apple Pay',
}

export const ALL_COUNTRIES: CountryCode[] = ['EG', 'MA', 'AE', 'SA']
export const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'card_visa', 'card_mastercard', 'mada', 'meeza', 'fawry', 'apple_pay'
]

export const THRESHOLDS = {
  HEALTHY: 75,
  WARNING: 65,
  CRITICAL: 0,
} as const

export const AUTH_RATE_THRESHOLD_LINE = 65

export const BUCKET_SIZE_MINUTES = 5
export const TOTAL_HOURS = 6
export const TOTAL_BUCKETS = (TOTAL_HOURS * 60) / BUCKET_SIZE_MINUTES // 72
