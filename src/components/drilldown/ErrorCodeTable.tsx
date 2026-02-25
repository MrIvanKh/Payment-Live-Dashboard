import type { DrillDownData } from '../../types'

interface Props {
  errorCodes: DrillDownData['errorCodes']
}

const CATEGORY_COLORS = {
  'PROCESSOR ERRORS': '#ef4444',
  'ISSUER DECLINES': '#eab308',
  'NETWORK ISSUES': '#8b5cf6',
}

export function ErrorCodeTable({ errorCodes }: Props) {
  if (errorCodes.length === 0) return null

  // Group by category
  const categories = ['PROCESSOR ERRORS', 'ISSUER DECLINES', 'NETWORK ISSUES'] as const
  const grouped = categories.reduce((acc, cat) => {
    acc[cat] = errorCodes.filter(e => e.category === cat)
    return acc
  }, {} as Record<typeof categories[number], typeof errorCodes>)

  return (
    <div>
      <h3 className="text-primary font-semibold text-sm mb-2">Error Code Breakdown</h3>
      <div className="rounded-lg border border-subtle overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-row text-muted">
              <th className="text-left px-3 py-2 font-medium">Error Code</th>
              <th className="text-right px-3 py-2 font-medium">Count</th>
              <th className="text-right px-3 py-2 font-medium">% of Total</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => {
              const codes = grouped[cat]
              if (codes.length === 0) return null
              return [
                <tr key={`header-${cat}`} className="bg-card/60">
                  <td colSpan={3} className="px-3 py-1.5 font-semibold text-xs" style={{ color: CATEGORY_COLORS[cat] }}>
                    {cat}
                  </td>
                </tr>,
                ...codes.map(code => (
                  <tr key={code.code} className="border-t border-subtle/50 hover:bg-row/50 transition-colors">
                    <td className="px-3 py-1.5 font-mono text-primary">{code.code}</td>
                    <td className="px-3 py-1.5 text-right text-primary">{code.count}</td>
                    <td className="px-3 py-1.5 text-right text-muted">{code.pct.toFixed(1)}%</td>
                  </tr>
                ))
              ]
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
