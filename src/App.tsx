import { useDashboardState } from './hooks/useDashboardState'
import { TopBar } from './components/layout/TopBar'
import { AnomalyBanner } from './components/anomaly/AnomalyBanner'
import { FilterBar } from './components/filters/FilterBar'
import { SummaryRow } from './components/SummaryRow'
import { ProcessorHealthGrid } from './components/processors/ProcessorHealthGrid'
import { AuthRateTimeSeriesChart } from './components/chart/AuthRateTimeSeriesChart'
import { DrillDownPanel } from './components/drilldown/DrillDownPanel'

export default function App() {
  const {
    filters,
    toggleCountry,
    togglePaymentMethod,
    clearFilters,
    selectedProcessor,
    setSelectedProcessor,
    buckets,
    anomalies,
    drillDownData,
  } = useDashboardState()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopBar />
      <AnomalyBanner anomalies={anomalies} />
      <FilterBar
        filters={filters}
        onToggleCountry={toggleCountry}
        onTogglePaymentMethod={togglePaymentMethod}
        onClear={clearFilters}
      />

      <main className="flex-1 p-6 space-y-4">
        <SummaryRow buckets={buckets} anomalies={anomalies} />
        <ProcessorHealthGrid
          buckets={buckets}
          anomalies={anomalies}
          selectedProcessor={selectedProcessor}
          onSelectProcessor={setSelectedProcessor}
        />

        {/* Chart + Drill-down layout */}
        <div className="flex gap-4 min-w-0 overflow-hidden">
          <div className={selectedProcessor ? 'flex-[58] min-w-0' : 'w-full'}>
            <AuthRateTimeSeriesChart
              buckets={buckets}
              anomalies={anomalies}
              selectedProcessor={selectedProcessor}
              onSelectProcessor={setSelectedProcessor}
            />
          </div>

          {selectedProcessor && drillDownData && (
            <div className="flex-[42] min-w-0 bg-card rounded-lg border border-subtle p-4">
              <DrillDownPanel
                processor={selectedProcessor}
                data={drillDownData}
                anomaly={anomalies.find(a => a.processor === selectedProcessor)}
                onClose={() => setSelectedProcessor(null)}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
