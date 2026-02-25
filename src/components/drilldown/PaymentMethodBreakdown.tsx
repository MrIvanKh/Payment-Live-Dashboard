import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts'
import type { DrillDownData } from '../../types'
import { PAYMENT_METHOD_LABELS } from '../../constants'

interface Props {
  byPaymentMethod: DrillDownData['byPaymentMethod']
}

export function PaymentMethodBreakdown({ byPaymentMethod }: Props) {
  if (byPaymentMethod.length === 0) return null

  const data = byPaymentMethod.map(m => ({
    method: PAYMENT_METHOD_LABELS[m.method],
    authRate: m.authRate,
    total: m.total,
  }))

  return (
    <div>
      <h3 className="text-primary font-semibold text-sm mb-2">Auth Rate by Payment Method</h3>
      <ResponsiveContainer width="100%" height={data.length * 36 + 20}>
        <BarChart data={data} layout="vertical" margin={{ left: 4, right: 40, top: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fill: '#8b8fa8', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="method" tick={{ fill: '#8b8fa8', fontSize: 11 }} axisLine={false} tickLine={false} width={72} />
          <Tooltip
            formatter={(val: number, _name: string, props: { payload?: { total: number } }) => [`${val.toFixed(1)}% (${props.payload?.total ?? 0} txns)`]}
            contentStyle={{ background: '#1a1d27', border: '1px solid #2d3148', borderRadius: 6, fontSize: 12 }}
          />
          <Bar dataKey="authRate" radius={[0, 3, 3, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.authRate >= 75 ? '#22c55e' : entry.authRate >= 65 ? '#eab308' : '#ef4444'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
