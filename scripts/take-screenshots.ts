/**
 * Automated screenshot script for Duna Dashboard demo.
 * Captures 5 annotated screenshots showing all key features.
 * Run: npx tsx scripts/take-screenshots.ts
 * Output: screenshots/ directory
 */

import { chromium } from 'playwright'
import { mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'screenshots')
mkdirSync(OUT_DIR, { recursive: true })

const BASE_URL = 'http://localhost:5173'
const VIEWPORT = { width: 1440, height: 860 }

// Inject a visible annotation overlay into the page
async function annotate(page: any, annotations: { x: number; y: number; text: string; color?: string; arrow?: 'right' | 'down' | 'left' }[]) {
  await page.evaluate((items: typeof annotations) => {
    const existing = document.getElementById('__demo-annotations__')
    if (existing) existing.remove()
    const container = document.createElement('div')
    container.id = '__demo-annotations__'
    container.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:99999'
    for (const item of items) {
      const el = document.createElement('div')
      el.style.cssText = `position:absolute;left:${item.x}px;top:${item.y}px;`
      const color = item.color || '#facc15'
      const label = document.createElement('div')
      label.style.cssText = `
        background:${color};color:#000;font-family:monospace;font-size:12px;font-weight:bold;
        padding:4px 8px;border-radius:4px;white-space:nowrap;display:inline-block;
        box-shadow:0 2px 8px rgba(0,0,0,0.5);
      `
      label.textContent = item.text
      el.appendChild(label)
      container.appendChild(el)
    }
    document.body.appendChild(container)
  }, annotations)
}

async function removeAnnotations(page: any) {
  await page.evaluate(() => {
    const el = document.getElementById('__demo-annotations__')
    if (el) el.remove()
  })
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: VIEWPORT })
  const page = await context.newPage()

  console.log('Navigating to', BASE_URL)
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)

  // ── Screenshot 1: Full dashboard overview ────────────────────────────────
  console.log('Shot 1: Full dashboard overview')
  await annotate(page, [
    { x: 8,   y: 42,  text: '① Red anomaly banner — visible on load, no interaction needed', color: '#ef4444' },
    { x: 8,   y: 140, text: '② 4 processor health cards — CRITICAL badge on NilePayments', color: '#facc15' },
    { x: 8,   y: 280, text: '③ Live time-series: NilePayments (purple) collapses after 13:00', color: '#8b5cf6' },
    { x: 900, y: 280, text: '④ Red shading = anomaly window', color: '#ef4444' },
    { x: 8,   y: 80,  text: '⑤ Summary: auth rate · volume · active anomaly count', color: '#22c55e' },
  ])
  await page.screenshot({ path: join(OUT_DIR, '01-overview.png'), fullPage: false })
  await removeAnnotations(page)
  console.log('  → screenshots/01-overview.png')

  // ── Screenshot 2: Zoom on anomaly banner + processor cards ───────────────
  console.log('Shot 2: Anomaly banner close-up')
  await page.evaluate(() => window.scrollTo(0, 0))
  await annotate(page, [
    { x: 6,   y: 44,  text: 'Processor name', color: '#ef4444' },
    { x: 200, y: 44,  text: 'Current auth rate', color: '#ef4444' },
    { x: 420, y: 44,  text: 'Drop from baseline (pp)', color: '#ef4444' },
    { x: 620, y: 44,  text: 'Anomaly start time (UTC)', color: '#ef4444' },
    { x: 8,   y: 135, text: 'CRITICAL badge + rate in red on NilePayments card', color: '#facc15' },
    { x: 8,   y: 185, text: 'Drop amount and start time on card', color: '#facc15' },
    { x: 380, y: 135, text: 'Other processors: HEALTHY (green)', color: '#22c55e' },
  ])
  await page.screenshot({ path: join(OUT_DIR, '02-anomaly-banner.png'), clip: { x: 0, y: 0, width: 1440, height: 310 } })
  await removeAnnotations(page)
  console.log('  → screenshots/02-anomaly-banner.png')

  // ── Screenshot 3: Chart close-up with threshold + anomaly markers ────────
  console.log('Shot 3: Chart with markers')
  await annotate(page, [
    { x: 900, y: 295, text: '65% threshold line', color: '#ef4444' },
    { x: 850, y: 330, text: 'NilePayments annotation — anomaly start', color: '#ef4444' },
    { x: 950, y: 390, text: 'NilePayments (purple) drops below threshold', color: '#8b5cf6' },
    { x: 100, y: 330, text: 'Other processors stable (PayGate · GlobalPay · ArabTech)', color: '#22c55e' },
    { x: 8,   y: 295, text: 'Overall line (white/dim) masks the per-processor signal — drill down to reveal it', color: '#e8eaf0' },
  ])
  await page.screenshot({ path: join(OUT_DIR, '03-chart-markers.png'), clip: { x: 0, y: 280, width: 1440, height: 380 } })
  await removeAnnotations(page)
  console.log('  → screenshots/03-chart-markers.png')

  // ── Screenshot 4: Drill-down panel open (click NilePayments card) ────────
  console.log('Shot 4: Drill-down panel')
  // Click the NilePayments processor card
  const cards = await page.locator('button').all()
  // Find the NilePayments card by its text content
  for (const card of cards) {
    const text = await card.textContent()
    if (text && text.includes('NilePayments')) {
      await card.click()
      break
    }
  }
  await page.waitForTimeout(500)
  await annotate(page, [
    { x: 760, y: 295, text: '① Failure category breakdown — stacked bar', color: '#facc15' },
    { x: 760, y: 420, text: '② Error code table grouped by category', color: '#facc15' },
    { x: 760, y: 530, text: '③ processor_timeout & configuration_error dominate', color: '#ef4444' },
    { x: 760, y: 650, text: '④ Diagnosis: "⚠ Processor-side technical failure"', color: '#ef4444' },
    { x: 8,   y: 295, text: 'Main chart stays visible for temporal context', color: '#22c55e' },
  ])
  await page.screenshot({ path: join(OUT_DIR, '04-drilldown-panel.png'), fullPage: false })
  await removeAnnotations(page)
  console.log('  → screenshots/04-drilldown-panel.png')

  // ── Screenshot 5: Filter interaction ────────────────────────────────────
  console.log('Shot 5: Filter interaction')
  // Close drill-down first
  const closeBtn = page.locator('button').filter({ hasText: '×' })
  if (await closeBtn.count() > 0) await closeBtn.click()
  await page.waitForTimeout(300)

  // Click Egypt filter chip
  const egChip = page.locator('button').filter({ hasText: /Egypt/ })
  if (await egChip.count() > 0) await egChip.first().click()
  await page.waitForTimeout(400)

  await annotate(page, [
    { x: 8,   y: 65,  text: 'Egypt filter active — chips toggle on/off', color: '#3b82f6' },
    { x: 8,   y: 295, text: 'Chart recalculates using only EG transactions', color: '#facc15' },
    { x: 8,   y: 140, text: 'Cards recompute auth rates for EG traffic only', color: '#facc15' },
    { x: 8,   y: 85,  text: 'Filters cascade: raw txns → buckets → anomaly detection → drill-down', color: '#22c55e' },
  ])
  await page.screenshot({ path: join(OUT_DIR, '05-filter-active.png'), fullPage: false })
  await removeAnnotations(page)
  console.log('  → screenshots/05-filter-active.png')

  await browser.close()

  console.log('\n✓ All screenshots saved to screenshots/')
  console.log('\nFiles:')
  console.log('  01-overview.png      — full dashboard on load, all 5 features labelled')
  console.log('  02-anomaly-banner.png — red banner + processor cards close-up')
  console.log('  03-chart-markers.png  — time-series chart with threshold + anomaly annotations')
  console.log('  04-drilldown-panel.png — drill-down open: failure category + error table + diagnosis')
  console.log('  05-filter-active.png  — Egypt filter active, chart recomputed')
})()
