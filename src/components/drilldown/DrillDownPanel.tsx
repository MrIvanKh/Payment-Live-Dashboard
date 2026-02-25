import type { ProcessorId, DrillDownData, Anomaly } from '../../types'
import { PROCESSOR_COLORS } from '../../constants'
import { formatPct, getStatusLabel } from '../../utils/formatting'
import { AnomalyBadge } from '../anomaly/AnomalyBadge'
import { FailureCategoryChart } from './FailureCategoryChart'
import { ErrorCodeTable } from './ErrorCodeTable'
import { CountryBreakdownChart } from './CountryBreakdownChart'
import { PaymentMethodBreakdown } from './PaymentMethodBreakdown'

interface Props {
  processor: ProcessorId
  data: DrillDownData
  anomaly: Anomaly | undefined
  onClose: () => void
}

export function DrillDownPanel({ processor, data, anomaly, onClose }: Props) {
  const color = PROCESSOR_COLORS[processor]
  const status = getStatusLabel(data.overallAuthRate)

  const { failureByCategory } = data
  const processorDominate = failureByCategory.processorErrors > failureByCategory.issuerDeclines

  return (
    <div className="animate-slide-in flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sticky top-0 bg-card pt-1 pb-3 border-b border-subtle">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
          <h2 className="text-primary font-bold text-base">{processor}</h2>
          <AnomalyBadge status={status} />
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: status === 'CRITICAL' ? '#ef4444' : color }}>
              {formatPct(data.overallAuthRate)}
            </div>
            {anomaly && (
              <div className="text-xs text-muted">
                baseline {formatPct(anomaly.baselineRate)}
                <span className="text-critical ml-1">−{anomaly.dropPp.toFixed(1)}pp</span>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-muted hover:text-primary transition-colors text-lg leading-none w-7 h-7 flex items-center justify-center rounded border border-subtle hover:border-primary/40"
          >
            ×
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-row rounded p-3">
          <div className="text-lg font-bold text-primary">{data.totalTransactions.toLocaleString()}</div>
          <div className="text-muted text-xs">Total Transactions</div>
        </div>
        <div className="bg-row rounded p-3">
          <div className="text-lg font-bold text-primary">{data.failureByCategory.approved.toLocaleString()}</div>
          <div className="text-muted text-xs">Approved</div>
        </div>
      </div>

      {/* Failure category chart */}
      <div className="mb-4">
        <FailureCategoryChart data={data} />
      </div>

      {/* Error code table */}
      <div className="mb-4">
        <ErrorCodeTable errorCodes={data.errorCodes} />
      </div>

      {/* Country breakdown */}
      <div className="mb-4">
        <CountryBreakdownChart byCountry={data.byCountry} />
      </div>

      {/* Payment method breakdown */}
      <div className="mb-4">
        <PaymentMethodBreakdown byPaymentMethod={data.byPaymentMethod} />
      </div>

      {/* Diagnosis callout */}
      <div className={`rounded-lg border p-3 mt-auto ${processorDominate ? 'bg-red-950/50 border-critical/40' : 'bg-green-950/30 border-healthy/30'}`}>
        <p className="text-sm font-medium" style={{ color: processorDominate ? '#ef4444' : '#22c55e' }}>
          {processorDominate
            ? `⚠ Processor-side technical failure detected. Escalate to ${processor} technical team.`
            : '✓ Normal customer-side decline activity. No action required.'}
        </p>
      </div>
    </div>
  )
}
