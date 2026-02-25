import { clsx } from 'clsx'
import type { CountryCode, PaymentMethod, DashboardFilters } from '../../types'
import { ALL_COUNTRIES, ALL_PAYMENT_METHODS, COUNTRY_LABELS, PAYMENT_METHOD_LABELS } from '../../constants'

interface Props {
  filters: DashboardFilters
  onToggleCountry: (c: CountryCode) => void
  onTogglePaymentMethod: (m: PaymentMethod) => void
  onClear: () => void
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
        active
          ? 'bg-blue-600 border-blue-500 text-white'
          : 'bg-card border-subtle text-muted hover:border-primary/40 hover:text-primary'
      )}
    >
      {label}
    </button>
  )
}

export function FilterBar({ filters, onToggleCountry, onTogglePaymentMethod, onClear }: Props) {
  const hasFilters = filters.countries.length > 0 || filters.paymentMethods.length > 0
  return (
    <div className="px-6 py-3 border-b border-subtle bg-card flex items-center gap-4 flex-wrap">
      <span className="text-muted text-xs font-medium uppercase tracking-wider min-w-fit">Country</span>
      <div className="flex gap-2 flex-wrap">
        {ALL_COUNTRIES.map(c => (
          <Chip
            key={c}
            label={COUNTRY_LABELS[c]}
            active={filters.countries.includes(c)}
            onClick={() => onToggleCountry(c)}
          />
        ))}
      </div>
      <div className="w-px h-4 bg-subtle mx-1" />
      <span className="text-muted text-xs font-medium uppercase tracking-wider min-w-fit">Method</span>
      <div className="flex gap-2 flex-wrap">
        {ALL_PAYMENT_METHODS.map(m => (
          <Chip
            key={m}
            label={PAYMENT_METHOD_LABELS[m]}
            active={filters.paymentMethods.includes(m)}
            onClick={() => onTogglePaymentMethod(m)}
          />
        ))}
      </div>
      {hasFilters && (
        <button
          onClick={onClear}
          className="ml-auto text-xs text-muted hover:text-critical transition-colors"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}
