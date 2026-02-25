import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  Legend, ResponsiveContainer
} from 'recharts'
import type { DrillDownData } from '../../types'

interface Props {
  data: DrillDownData
}

export function FailureCategoryChart({ data }: Props) {
  const { failureByCategory, totalTransactions } = data
  const { approved, issuerDeclines, processorErrors, networkTimeouts } = failureByCategory

  const chartData = [
    {
      name: 'Failure Mix',
      Approved: (approved / totalTransactions) * 100,
      'Issuer Declined': (issuerDeclines / totalTransactions) * 100,
      'Processor Errors': (processorErrors / totalTransactions) * 100,
      'Network Timeouts': (networkTimeouts / totalTransactions) * 100,
    }
  ]

  const processorDominate = processorErrors > issuerDeclines

  return (
    <div>
      <h3 className="text-primary font-semibold text-sm mb-1">Failure Category Breakdown</h3>
      <p className="text-muted text-xs mb-3">
        {processorDominate
          ? 'Processor errors exceed issuer declines — PSP infrastructure failure'
          : 'Normal decline pattern — issuer declines dominant'}
      </p>

      <ResponsiveContainer width="100%" height={80}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fill: '#8b8fa8', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={false} width={0} />
          <Tooltip
            formatter={(val: number) => [`${val.toFixed(1)}%`]}
            contentStyle={{ background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 6, fontSize: 12 }}
            labelStyle={{ color: '#8b8fa8' }}
          />
          <Bar dataKey="Approved" stackId="a" fill="#22c55e" />
          <Bar dataKey="Issuer Declined" stackId="a" fill="#eab308" />
          <Bar dataKey="Processor Errors" stackId="a" fill="#ef4444" />
          <Bar dataKey="Network Timeouts" stackId="a" fill="#8b5cf6" />
          <Legend wrapperStyle={{ fontSize: 11, color: '#8b8fa8' }} />
        </BarChart>
      </ResponsiveContainer>

      {/* Raw counts */}
      <div className="grid grid-cols-4 gap-2 mt-2">
        {[
          { label: 'Approved', count: approved, color: '#22c55e' },
          { label: 'Issuer', count: issuerDeclines, color: '#eab308' },
          { label: 'Proc. Error', count: processorErrors, color: '#ef4444' },
          { label: 'Network', count: networkTimeouts, color: '#8b5cf6' },
        ].map(item => (
          <div key={item.label} className="bg-row rounded p-2 text-center">
            <div className="text-lg font-bold" style={{ color: item.color }}>{item.count}</div>
            <div className="text-muted text-xs">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
