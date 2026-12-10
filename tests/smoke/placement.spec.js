// pages/placement.html: a tooltip, a popover and a menu opened from the
// corners, the edges and the center of the viewport, from a scroll container,
// a transformed ancestor and a fixed ancestor, for each placement, in LTR and
// RTL. Floating UI may flip or shift, so the checks are on where the floating
// element ends up, not on the placement asked for: inside the viewport, off its
// trigger, and not cut off by a scroll container it sits in.
//
// It isn't a smoke scenario (those are per kitchen sink component, and run for
// every config): positioning doesn't depend on a config's styles, so the
// matrix runs once per engine on the working copy.
//
// A case that fails because of a Bootstrap bug is listed in known-issues.js
// with `scenario: 'placement'`, the `kind`, `placement`, `align` (menus), `dir`,
// `group` and `position` that fail, and its tracking issue; the test is then
// marked `test.fail()`. An entry matches every case it names, so leaving a
// field out widens it.
import { expect, test } from '@playwright/test'
import { knownFor, known } from './shared.js'

const URL = '/pages/placement.html'
const SIDES = ['top', 'right', 'bottom', 'left']
const KINDS = ['tooltip', 'popover', 'menu']

// How each component opens and where its floating element is.
const OPEN = {
  tooltip: { open: trigger => trigger.focus(), floating: '.tooltip' },
  popover: { open: trigger => trigger.click(), floating: '.popover' },
  menu: { open: trigger => trigger.click(), floating: '.menu.show' }
}

// In the page: what is wrong with the floating element's position, as a list.
function problems({ trigger, floating }) {
  const box = element => {
    const { left, top, right, bottom } = element.getBoundingClientRect()
    return {
      left, top, right, bottom
    }
  }

  const shown = box(floating)
  const from = box(trigger)
  const found = []
  const width = document.documentElement.clientWidth
  const height = document.documentElement.clientHeight
  const round = rect => Object.values(rect).map(value => Math.round(value)).join(', ')

  if (shown.right - shown.left < 1 || shown.bottom - shown.top < 1) {
    found.push('it has no size')
  }

  if (shown.left < -0.5 || shown.top < -0.5 || shown.right > width + 0.5 || shown.bottom > height + 0.5) {
    found.push(`it leaves the viewport (${width}x${height}) at ${round(shown)}`)
  }

  if (Math.min(shown.right, from.right) - Math.max(shown.left, from.left) > 1 && Math.min(shown.bottom, from.bottom) - Math.max(shown.top, from.top) > 1) {
    found.push(`it covers its trigger: ${round(shown)} over ${round(from)}`)
  }

  for (let ancestor = floating.parentElement; ancestor && ancestor !== document.body && ancestor !== document.documentElement; ancestor = ancestor.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(ancestor)
    if (overflowX === 'visible' && overflowY === 'visible') {
      continue
    }

    const clip = box(ancestor)
    if (shown.left < clip.left - 1 || shown.top < clip.top - 1 || shown.right > clip.right + 1 || shown.bottom > clip.bottom + 1) {
      found.push(`${ancestor.className || ancestor.localName} cuts it off: ${round(shown)} in ${round(clip)}`)
    }
  }

  return found
}

// Puts the cell in front of the viewport's edges or inside its container.
async function bring(page, cell) {
  const group = await cell.getAttribute('data-pg-group')
  if (group === 'viewport') {
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.pg-stage').offsetTop))
  } else if (group === 'scroll') {
    await page.locator('[data-pg-scroller]').evaluate(scroller => scroller.scrollIntoView({ block: 'center' }))
    await cell.evaluate(element => element.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
  } else {
    await cell.evaluate(element => element.scrollIntoView({ block: 'center' }))
  }
}

function cases() {
  const list = []
  for (const dir of ['ltr', 'rtl']) {
    for (const placement of SIDES) {
      list.push({ dir, placement, align: 'start' })
    }

    // The alignment only matters to a menu: its `end` side, once per side.
    for (const placement of SIDES) {
      list.push({
        dir, placement, align: 'end', only: ['menu']
      })
    }
  }

  return list
}

test.describe('placement matrix', () => {
  for (const {
    dir, placement, align, only
  } of cases()) {
    for (const kind of only ?? KINDS) {
      const name = `${kind} ${placement}${kind === 'menu' ? `-${align}` : ''} ${dir}`
      test(name, async ({ page, browserName }) => {
        const matches = (entry, group, position) =>
          (entry.kind ?? kind) === kind && (entry.placement ?? placement) === placement && (entry.align ?? align) === align &&
          (entry.dir ?? dir) === dir && (entry.group ?? group) === group && (entry.position ?? position) === position

        await page.goto(`${URL}?chrome=0&freeze&dir=${dir}&placement=${placement}&align=${align}`)
        await page.waitForFunction(() => window.bootstrap)
        const cells = page.locator('.pg-cell')
        const count = await cells.count()
        expect(count, 'cells on the page').toBe(14)

        const failures = []
        const fixed = []
        for (let index = 0; index < count; index++) {
          const cell = cells.nth(index)
          const group = await cell.getAttribute('data-pg-group')
          const position = await cell.getAttribute('data-pg-position')
          const trigger = cell.locator(`[data-pg-kind="${kind}"]`)
          const label = `${group} ${position}`
          const entries = knownFor(known.filter(entry => entry.scenario === 'placement' && matches(entry, group, position)), 'working', browserName)

          await bring(page, cell)
          await OPEN[kind].open(trigger)
          const element = kind === 'menu' ? cell.locator(OPEN[kind].floating) : page.locator(OPEN[kind].floating)
          await expect(element).toBeVisible()

          // Floating UI positions in a frame of its own: ask until it settles.
          const handles = { trigger: await trigger.elementHandle(), floating: await element.elementHandle() }
          let found = []
          const settled = await expect.poll(async () => {
            found = await page.evaluate(problems, handles)
            return found.length
          }, { timeout: 2000 }).toBe(0).then(() => true, () => false)

          if (!settled) {
            (entries.length > 0 ? fixed : failures).push(`${label}: ${found.join('; ')}`)
          } else if (entries.length > 0) {
            failures.push(`${label}: passes now, remove its entry in known-issues.js (#${entries[0].issue})`)
          }

          // Close it before the next one: Escape closes all three.
          await page.keyboard.press('Escape')
          await expect(element).toHaveCount(0)

          await page.evaluate(() => document.activeElement?.blur())
        }

        if (fixed.length > 0) {
          test.info().annotations.push({ type: 'known', description: fixed.join('\n') })
        }

        expect(failures, `${name}: ${failures.length} of ${count} cells`).toEqual([])
      })
    }
  }
})
