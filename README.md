# Duna Payment Health Dashboard

Real-time payment processor health monitoring for Duna Marketplace (MENA e-commerce). Surfaces PSP authorization anomalies within minutes, with full diagnostic drill-down to distinguish processor infrastructure failures from normal issuer-side customer declines.

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Design Decisions

### Why this matters
Traditional dashboards aggregate daily stats every 6 hours. This dashboard uses 5-minute buckets over a 6-hour window — anomalies become visible within 15 minutes of onset rather than hours later.

### Anomaly detection
Pure algorithmic detection (not hardcoded): computes a baseline auth rate from the first 3 hours of data, then scans the evaluation window for any 3 consecutive buckets averaging 15+ percentage points below baseline. This avoids false positives from normal variance while catching real degradations within 15 minutes.

### The diagnostic insight
The key value of the drill-down is the failure category chart. NilePayments shows:
- **Healthy period**: 18% issuer declines, 3% processor errors, 1% network timeouts — normal customer behavior
- **Degraded period**: 14% issuer declines, 33% processor errors, 8% network timeouts — unambiguous PSP infrastructure failure

Issuer declines are customer-caused (can't be fixed by ops). Processor errors and network timeouts are PSP-caused and require immediate escalation to the processor's technical team.

### Visualization choices
- **Recharts ComposedChart**: native `ReferenceArea` and `ReferenceLine` support for anomaly shading and threshold line
- **5 lines on one chart**: overall + 4 processors; the overall rate masks the NilePayments collapse (drops only ~4pp) — only the per-processor view reveals it
- **Y-axis anchored 0–100**: never auto-scaled; auth rate context collapses on auto-scale
- **Dark theme**: Grafana-inspired palette; high-contrast anomaly indicators visible immediately

### Data architecture
Static generated JSON (no backend) — data loads synchronously so the anomaly banner is visible on frame 1, not after a loading spinner. `useMemo` chains ensure filter changes cascade through aggregation → anomaly detection → drill-down in a single render pass.

### Filter cascade
Country and payment method filters operate on raw transactions before aggregation. This means the error code table and breakdowns always reflect the filtered population — if you filter to Egypt only, you see only Egyptian transaction error codes.
