export function formatPct(value: number | null, decimals = 1): string {
  if (value === null) return '—'
  return `${value.toFixed(decimals)}%`
}

export function formatTime(date: Date): string {
  const h = date.getUTCHours().toString().padStart(2, '0')
  const m = date.getUTCMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
}

export function formatNumber(n: number): string {
  return n.toLocaleString()
}

export function getStatusLabel(authRate: number | null): 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'NO DATA' {
  if (authRate === null) return 'NO DATA'
  if (authRate >= 75) return 'HEALTHY'
  if (authRate >= 65) return 'WARNING'
  return 'CRITICAL'
}

export function getStatusColor(status: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'NO DATA'): string {
  switch (status) {
    case 'HEALTHY': return '#22c55e'
    case 'WARNING': return '#eab308'
    case 'CRITICAL': return '#ef4444'
    default: return '#8b8fa8'
  }
}
