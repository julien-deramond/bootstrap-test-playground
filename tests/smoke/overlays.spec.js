// pages/overlays.html: overlays opened over other overlays. Dialogs and
// drawers are native <dialog> elements opened with showModal(), so they sit in
// the top layer, where z-index doesn't apply: the one opened last is on top.
// Each case opens a combination and checks, as a user would meet it, that the
// element meant to be on top is what `elementFromPoint` returns at its center
// and that a real click reaches it.
//
// It isn't a smoke scenario (those are per kitchen sink component and run for
// every config): what is on top comes from the top layer, not from a config's
// styles, so the cases run once per engine on the working copy.
//
// A case that fails because of a Bootstrap bug is listed in known-issues.js
// with `scenario: 'overlays'`, the `case` that fails and its tracking issue;
// the test is then marked `test.fail()`.
import { expect, test } from '@playwright/test'
import { known, knownFor } from './shared.js'

const URL = '/pages/overlays.html?chrome=0&freeze'

// Opens the stack: each step clicks an opener on the page, then the one it
// reveals. `top` holds the control that must be on top once all are open.
const STACKS = [
  {
    name: 'dialog from a dialog',
    steps: ['[data-bs-target="#nest-a"]', '[data-pg-target="#nest-b"]'],
    overlays: ['#nest-a', '#nest-b']
  },
  {
    name: 'drawer from a dialog',
    steps: ['[data-bs-target="#dd-dialog"]', '[data-pg-target="#dd-drawer"]'],
    overlays: ['#dd-dialog', '#dd-drawer']
  },
  {
    name: 'dialog from a drawer',
    steps: ['[data-bs-target="#da-drawer"]', '[data-pg-target="#da-dialog"]'],
    overlays: ['#da-drawer', '#da-dialog']
  },
  {
    name: 'drawer over a fullscreen dialog',
    steps: ['[data-bs-target="#fs-dialog"]', '[data-pg-target="#fs-drawer"]'],
    overlays: ['#fs-dialog', '#fs-drawer']
  }
]

// What is at the center of the element: the element or a descendant of it.
const onTop = element => element.evaluate(node => {
  const { left, top, width, height } = node.getBoundingClientRect()
  const hit = document.elementFromPoint(left + (width / 2), top + (height / 2))
  return Boolean(hit) && (hit === node || node.contains(hit))
})

const locked = page => page.evaluate(() => document.documentElement.classList.contains('dialog-open'))

async function load(page) {
  await page.goto(URL)
  await page.waitForFunction(() => window.bootstrap)
}

test.describe('overlay stacking', () => {
  for (const { name, steps, overlays } of STACKS) {
    test(name, async ({ page, browserName }) => {
      const [entry] = knownFor(known.filter(item => item.scenario === 'overlays' && item.case === name), 'working', browserName)
      test.fail(Boolean(entry), `known upstream bug, #${entry?.issue}`)

      await load(page)
      const [under, over] = overlays.map(selector => page.locator(selector))
      const probe = over.locator('[data-pg-probe]')
      const opener = page.locator(steps[0])
      const inner = under.locator(steps[1])

      // WebKit doesn't focus a button on click, so focus each opener first: the
      // focus a closing overlay gives back is the one its opener had.
      await opener.focus()
      await opener.click()
      await expect(under).toHaveJSProperty('open', true)
      await inner.focus()
      await inner.click()
      await expect(over).toHaveJSProperty('open', true)

      // The last one opened is on top and takes the click, whatever the
      // z-index map says: the drawer is under the dialog in it.
      expect(await onTop(probe), 'the last opened overlay is on top').toBe(true)
      expect(await onTop(under.locator('.dialog-header, .drawer-header').first()), 'the first one is covered').toBe(false)
      await probe.click()
      await expect(probe).toHaveAttribute('data-pg-probed', 'true')
      expect(await locked(page), 'the page is locked').toBe(true)

      // Escape closes the top one, gives the first back with the focus on the
      // control that opened the second, and keeps the lock.
      await page.keyboard.press('Escape')
      await expect(over).toHaveJSProperty('open', false)
      await expect(under).toHaveJSProperty('open', true)
      await expect.poll(() => under.evaluate(node => node.contains(document.activeElement)), 'the focus is back in the first one').toBe(true)
      if (browserName !== 'webkit') {
        // WebKit leaves the focus on the dialog itself instead of the opener.
        await expect(inner).toBeFocused()
      }

      expect(await locked(page), 'the page stays locked under the first').toBe(true)

      // The second Escape closes the last one: the lock goes, the focus
      // returns to the control on the page.
      await page.keyboard.press('Escape')
      await expect(under).toHaveJSProperty('open', false)
      await expect(opener).toBeFocused()
      expect(await locked(page), 'the lock is released').toBe(false)
    })
  }

  for (const [name, selector, trigger, how] of [
    ['dialog', '#tips-dialog', '[data-bs-target="#tips-dialog"]', 'dialog'],
    ['drawer', '#tips-drawer', '[data-bs-target="#tips-drawer"]', 'drawer']
  ]) {
    test(`tooltip and popover in a ${name}`, async ({ page, browserName }) => {
      const [entry] = knownFor(known.filter(item => item.scenario === 'overlays' && item.case === `tooltip and popover in a ${name}`), 'working', browserName)
      test.fail(Boolean(entry), `known upstream bug, #${entry?.issue}`)

      await load(page)
      const overlay = page.locator(selector)
      await page.locator(trigger).click()
      await expect(overlay).toHaveJSProperty('open', true)

      const tooltipTrigger = overlay.locator('[data-pg-kind="tooltip"]')
      await tooltipTrigger.focus()
      const tooltip = page.locator('.tooltip')
      await expect(tooltip).toBeVisible()
      expect(await tooltip.evaluate((node, id) => node.closest('dialog')?.id === id, selector.slice(1)), 'the tooltip is inside the open overlay').toBe(true)
      expect(await onTop(tooltip), 'the tooltip is on top').toBe(true)

      // The tooltip may sit over the popover's button: put it away first.
      await tooltipTrigger.evaluate(node => node.blur())
      await expect(tooltip).toHaveCount(0)

      await overlay.locator('[data-pg-kind="popover"]').click()
      const popover = page.locator('.popover')
      await expect(popover).toBeVisible()
      expect(await popover.evaluate((node, id) => node.closest('dialog')?.id === id, selector.slice(1)), 'the popover is inside the open overlay').toBe(true)
      expect(await onTop(popover), 'the popover is on top').toBe(true)

      await overlay.locator(`[data-bs-dismiss="${how}"]`).click()
      await expect(overlay).toHaveJSProperty('open', false)
      await expect(page.locator('.tooltip, .popover'), `nothing is left once the ${name} closes`).toHaveCount(0)
    })
  }

  test('toast in a dialog', async ({ page, browserName }) => {
    const [entry] = knownFor(known.filter(item => item.scenario === 'overlays' && item.case === 'toast in a dialog'), 'working', browserName)
    test.fail(Boolean(entry), `known upstream bug, #${entry?.issue}`)

    await load(page)
    const dialog = page.locator('#toast-dialog')
    await page.locator('[data-bs-target="#toast-dialog"]').click()
    await expect(dialog).toHaveJSProperty('open', true)

    // Inside the dialog: on top, like a tooltip.
    await dialog.locator('[data-pg-toast="#toast-inside"]').click()
    const inside = page.locator('#toast-inside')
    await expect(inside).toHaveClass(/show/)
    expect(await onTop(inside), 'a toast inside the dialog is on top').toBe(true)

    // In the page's own container: under the dialog, whatever its z-index,
    // because the top layer wins. That is how the platform works, so the page
    // documents it; the toast shows once the dialog closes.
    await dialog.locator('[data-pg-toast="#toast-page"]').click()
    const outside = page.locator('#toast-page')
    await expect(outside).toHaveClass(/show/)
    expect(await onTop(outside), 'a toast in the page container is under a modal dialog').toBe(false)
    await dialog.locator('[data-bs-dismiss="dialog"]').click()
    await expect(dialog).toHaveJSProperty('open', false)
    expect(await onTop(outside), 'the toast shows once the dialog closes').toBe(true)
    await expect(page.locator('#toast-inside')).not.toHaveClass(/show/)
  })
})
