import {
  ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ReferenceArea, ResponsiveContainer
} from 'recharts'
import type { BucketData, ProcessorId, Anomaly } from '../../types'
import { PROCESSOR_COLORS, PROCESSOR_IDS, AUTH_RATE_THRESHOLD_LINE } from '../../constants'
import { CustomChartTooltip } from './CustomChartTooltip'

interface Props {
  buckets: BucketData[]
  anomalies: Anomaly[]
  selectedProcessor: ProcessorId | null
  onSelectProcessor: (p: ProcessorId | null) => void
}

export function AuthRateTimeSeriesChart({ buckets, anomalies, selectedProcessor, onSelectProcessor }: Props) {
  // Build chart data — one object per bucket
  const data = buckets.map(b => {
    const row: Record<string, number | null | string> = {
      label: b.label,
      overall: b.overall,
    }
    for (const pid of PROCESSOR_IDS) {
      row[pid] = b.byProcessor[pid]?.authRate ?? null
    }
    return row
  })

  // Thin out X axis labels
  const xAxisTicks = buckets
    .filter((_, i) => i % 6 === 0)
    .map(b => b.label)

  // Anomaly reference area for NilePayments (or any detected anomaly)
  const nileAnomaly = anomalies.find(a => a.processor === 'NilePayments')

  const lineOpacity = (pid: ProcessorId) => {
    if (!selectedProcessor) return 1
    return selectedProcessor === pid ? 1 : 0.2
  }

  return (
    <div className="bg-card rounded-lg border border-subtle p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-primary font-semibold text-sm">Authorization Rate — 6 Hour Window</h2>
          <p className="text-muted text-xs mt-0.5">5-minute buckets · Click a processor to isolate</p>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            {PROCESSOR_IDS.map(pid => (
              <div key={pid} className="flex items-center gap-1.5 text-xs">
                <div className="w-3 h-2 rounded-sm" style={{ backgroundColor: PROCESSOR_COLORS[pid] }} />
                <span className="text-muted">{pid}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-px" style={{ borderTop: '2px solid #e8eaf0', opacity: 0.5 }} />
              <span className="text-muted">Overall</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <div className="w-3 h-px border-t-2 border-dashed border-critical" />
            <span className="text-muted">65% threshold</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" vertical={false} />
          <XAxis
            dataKey="label"
            ticks={xAxisTicks}
            tick={{ fill: '#8b8fa8', fontSize: 11 }}
            axisLine={{ stroke: '#2d3148' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: '#8b8fa8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip content={<CustomChartTooltip />} />

          {/* Anomaly shading — from anomaly start to end of window */}
          {nileAnomaly && buckets.length > 0 && (
            <ReferenceArea
              x1={nileAnomaly.startLabel}
              x2={buckets[buckets.length - 1].label}
              fill="#ef4444"
              fillOpacity={0.08}
              strokeOpacity={0}
            />
          )}

          {/* Threshold line */}
          <ReferenceLine
            y={AUTH_RATE_THRESHOLD_LINE}
            stroke="#ef4444"
            strokeDasharray="6 3"
            strokeOpacity={0.6}
          />

          {/* Anomaly start vertical line */}
          {nileAnomaly && (
            <ReferenceLine
              x={nileAnomaly.startLabel}
              stroke="#ef4444"
              strokeDasharray="4 2"
              strokeOpacity={0.8}
              label={{
                value: `NilePayments`,
                fill: '#ef4444',
                fontSize: 10,
                position: 'insideTopLeft',
              }}
            />
          )}

          {/* Overall auth rate */}
          <Line
            dataKey="overall"
            name="Overall"
            stroke="#e8eaf0"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            opacity={selectedProcessor ? 0.15 : 0.6}
          />

          {/* Per-processor lines */}
          {PROCESSOR_IDS.map(pid => (
            <Line
              key={pid}
              dataKey={pid}
              name={pid}
              stroke={PROCESSOR_COLORS[pid]}
              strokeWidth={selectedProcessor === pid ? 2.5 : 1.5}
              dot={false}
              connectNulls={false}
              opacity={lineOpacity(pid)}
              activeDot={{ r: 4, strokeWidth: 0 }}
              onClick={() => onSelectProcessor(selectedProcessor === pid ? null : pid)}
              style={{ cursor: 'pointer' }}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
