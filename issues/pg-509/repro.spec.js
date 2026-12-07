// Fixed when picking the option that is already selected in a select-only
// combobox closes the list and returns focus to the toggle, without a
// `change.bs.combobox` event, since the value did not change. Today
// `_selectItem()` returns early when the option is already selected, so the
// list stays open and focus stays on the option.
import { test } from '../../tests/issues/fixtures.js'

test('picking the already selected option closes the list', async ({ page, repro }) => {
  await repro.open()

  const toggle = page.locator('[data-playground-repro] [data-bs-toggle="combobox"]').first()
  await toggle.focus()

  // Opens on the first option, moves to the second and picks it.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  // Guard: the first pick must close the list, or the measure is wrong, not the bug.
  const afterFirst = await toggle.getAttribute('aria-expanded')
  if (afterFirst !== 'false') {
    throw new Error(`the first pick left aria-expanded at "${afterFirst}", expected "false"`)
  }

  await toggle.evaluate(element => {
    window.__pg509Changes = 0
    element.addEventListener('change.bs.combobox', () => {
      window.__pg509Changes++
    })
  })

  // Opens on the selected option (the second), then picks it again.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  const expanded = await toggle.getAttribute('aria-expanded')
  const toggleFocused = await toggle.evaluate(element => document.activeElement === element)
  const changes = await page.evaluate(() => window.__pg509Changes)

  repro.verdict(
    expanded === 'false' && toggleFocused && changes === 0,
    `aria-expanded ${expanded}, toggle focused ${toggleFocused}, change.bs.combobox fired ${changes} time(s)`
  )
})
