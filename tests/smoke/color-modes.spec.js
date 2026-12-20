// pages/color-modes.html: each color mode the styles define, set on <html>,
// and the nested contexts (`data-bs-theme` on a subtree, three levels, a
// custom mode, `.color-scheme-dark` alone, a menu moved to <body>), each with
// every overlay opened from inside it. The page measures every case itself
// and marks its cell `data-result="pass"` or `"fail"`; this reads them.
//
// It isn't a smoke scenario (those are per kitchen sink component and run for
// every config): it runs once per engine with Bootstrap's defaults and with
// `color-modes-custom`, the config that defines custom modes.
//
// A cell that fails because of a Bootstrap bug is listed in known-issues.js
// with `scenario: 'color-modes'`, its `table` id, its `overlay` column and,
// when not every row fails, its `rows`. A listed cell that passes fails the
// test too: the fix landed, so remove the entry.
import { expect, test } from '@playwright/test'
import { known, knownFor } from './shared.js'

const CONFIGS = ['working', 'color-modes-custom']

for (const config of CONFIGS) {
  test(`color modes, ${config}`, async ({ page, browserName }) => {
    await page.goto(`/pages/color-modes.html?config=${config}&chrome=0&freeze`)
    await page.waitForFunction(() => document.documentElement.dataset.colorModeChecks === 'done', null, { timeout: 60_000 })

    const cells = await page.evaluate(() => [...document.querySelectorAll('#mode-checks td[data-result], #nested-checks td[data-result]')]
      .map(cell => ({
        table: cell.closest('table').id,
        row: cell.parentElement.dataset.mode ?? cell.parentElement.dataset.context,
        overlay: cell.dataset.overlay,
        result: cell.dataset.result,
        note: cell.querySelector('.badge').title
      })))

    // Both tables and every nested context ran (the custom mode one only
    // where the styles define it).
    expect(new Set(cells.map(cell => cell.table))).toEqual(new Set(['mode-checks', 'nested-checks']))
    const contexts = new Set(cells.filter(cell => cell.table === 'nested-checks').map(cell => cell.row))
    expect(contexts.size, 'nested contexts measured').toBe(config === 'working' ? 5 : 6)

    const entries = knownFor(known.filter(entry => entry.scenario === 'color-modes'), config, browserName)
    for (const { table, row, overlay, result, note } of cells) {
      const entry = entries.find(item => item.table === table && item.overlay === overlay && (!item.rows || item.rows.includes(row)))
      const name = `${table} ${row} ${overlay}`
      if (entry) {
        expect.soft(result, `${name}: known upstream bug #${entry.issue} no longer happens, remove its entry`).toBe('fail')
      } else {
        expect.soft(result, `${name}: ${note}`).toBe('pass')
      }
    }
  })
}
