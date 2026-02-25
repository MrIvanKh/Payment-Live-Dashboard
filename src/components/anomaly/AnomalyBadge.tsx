import { clsx } from 'clsx'

interface Props {
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'NO DATA'
}

export function AnomalyBadge({ status }: Props) {
  return (
    <span className={clsx(
      'inline-block px-2 py-0.5 rounded text-xs font-bold tracking-wide',
      status === 'HEALTHY' && 'bg-green-950 text-healthy border border-healthy/30',
      status === 'WARNING' && 'bg-yellow-950 text-warning border border-warning/30',
      status === 'CRITICAL' && 'bg-red-950 text-critical border border-critical/30',
      status === 'NO DATA' && 'bg-subtle text-muted border border-subtle',
    )}>
      {status}
    </span>
  )
}
