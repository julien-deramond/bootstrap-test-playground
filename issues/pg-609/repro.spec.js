// Fixed when the focus ring of a button, a toggle button and a nav link follows
// the root `--focus-ring-offset`, which this page sets to -2px as the Primer
// config does: each control's outline offset is then -2px. Today
// `.btn*:focus-visible`, `.btn-check:has(input:focus-visible)` and
// `.nav-link:focus-visible` set `--focus-ring-offset: 1px` on themselves, so
// the outline stays at 1px, outside the border.
import { test } from '../../tests/issues/fixtures.js'

test('the focus ring of buttons and nav links follows the root offset', async ({ page, repro }) => {
  await repro.open()

  const root = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bs-focus-ring-offset').trim())
  const offsets = {}

  // Tab reaches the button, the toggle button and the nav link, in this order.
  for (const name of ['button', 'toggle', 'nav-link']) {
    await page.keyboard.press('Tab')
    offsets[name] = await page.evaluate(() => {
      const focused = document.activeElement
      const target = focused.closest('[data-case]')
      return { case: target?.dataset.case, offset: getComputedStyle(target).outlineOffset }
    })
    if (offsets[name].case !== name) {
      throw new Error(`Tab reached "${offsets[name].case}" instead of "${name}"`)
    }
  }

  const found = Object.entries(offsets).map(([name, { offset }]) => `${name} ${offset}`).join(', ')
  const pass = Object.values(offsets).every(({ offset }) => offset === '-2px')
  repro.verdict(pass, `root --focus-ring-offset ${root}; outline-offset: ${found}`)
})
