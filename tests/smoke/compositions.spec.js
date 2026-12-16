// pages/compositions.html: the interactive nestings, where one component opens
// or acts inside another. Each case does what a user would do and checks what
// they would see: the inner overlay is visible and takes a real click, closing
// the outer one gives the focus back and leaves nothing open behind it, and a
// tab or an accordion group inside another acts only on its own group.
//
// It isn't a smoke scenario (those are per kitchen sink component and run for
// every config): the nesting comes from the markup of the page, so the cases
// run once per engine on the working copy, like overlays.spec.js.
//
// A case that fails because of a Bootstrap bug is listed in known-issues.js
// with `scenario: 'compositions'`, the `case` that fails and its tracking
// issue; the test is then marked `test.fail()`.
import { expect, test } from '@playwright/test'
import { known, knownFor } from './shared.js'

const URL = '/pages/compositions.html?chrome=0&freeze'

// What is at the center of the element: the element or a descendant of it.
const onTop = element => element.evaluate(node => {
  const { left, top, width, height } = node.getBoundingClientRect()
  const hit = document.elementFromPoint(left + (width / 2), top + (height / 2))
  return Boolean(hit) && (hit === node || node.contains(hit))
})

// The calendar of a datepicker is a manual popover, so it is the one popover
// element that is open.
const calendar = page => page.locator('[popover]:popover-open')

// A case known to fail upstream runs as `test.fail()`.
function markKnown(testInfo, name, browserName) {
  const [entry] = knownFor(known.filter(item => item.scenario === 'compositions' && item.case === name), 'working', browserName)
  test.fail(Boolean(entry), `known upstream bug, #${entry?.issue}`)
}

async function load(page) {
  await page.goto(URL)
  await page.waitForFunction(() => window.bootstrap)
}

// Scrolls the case into view so what is opened has room on screen.
const section = (page, id) => page.locator(`section[aria-labelledby="${id}"]`)

test.describe('compositions: overlays in overlays', () => {
  // [case id, outer kind, outer opener, inner trigger, how the inner part shows]
  const CASES = [
    {
      name: 'combobox in a dialog',
      id: 'combobox-in-dialog',
      overlay: '#cid',
      trigger: '.combobox-input',
      inner: '#cid .menu'
    },
    {
      name: 'datepicker in a dialog',
      id: 'datepicker-in-dialog',
      overlay: '#did',
      trigger: '#did-picker',
      inner: '[popover]:popover-open'
    },
    {
      name: 'datepicker in a drawer',
      id: 'datepicker-in-drawer',
      overlay: '#dird',
      trigger: '#dird-picker',
      inner: '[popover]:popover-open'
    }
  ]

  for (const { name, id, overlay, trigger, inner } of CASES) {
    test(name, async ({ page, browserName }, testInfo) => {
      markKnown(testInfo, name, browserName)
      await load(page)

      const stage = section(page, id)
      const outer = page.locator(overlay)
      const opener = stage.locator('[data-bs-toggle="dialog"], [data-bs-toggle="drawer"]').first()
      // WebKit doesn't focus a button on click: the focus a closing overlay
      // gives back is the one its opener had.
      await opener.focus()
      await opener.click()
      await expect(outer).toHaveJSProperty('open', true)

      const innerTrigger = outer.locator(trigger).first()
      await innerTrigger.focus()
      await innerTrigger.click()
      const part = page.locator(inner).first()
      await expect(part).toBeVisible()

      // The inner part is above the overlay's content and takes a real click.
      expect(await onTop(part), 'the inner overlay is on top').toBe(true)
      const target = part.locator('.menu-item, [data-bs-date], button').first()
      await expect(target).toBeVisible()
      expect(await target.evaluate(node => {
        const { left, top, width, height } = node.getBoundingClientRect()
        const hit = document.elementFromPoint(left + (width / 2), top + (height / 2))
        return Boolean(hit) && (hit === node || node.contains(hit))
      }), 'the first choice is reachable').toBe(true)

      // Escape closes the inner part first and keeps the outer overlay.
      await page.keyboard.press('Escape')
      await expect(part).toBeHidden()
      await expect(outer).toHaveJSProperty('open', true)

      // The second Escape closes the outer overlay, gives the focus back to
      // its opener and leaves no menu or calendar open behind it.
      await page.keyboard.press('Escape')
      await expect(outer).toHaveJSProperty('open', false)
      await expect(opener).toBeFocused()
      await expect(page.locator('[popover]:popover-open, .menu.show')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.classList.contains('dialog-open')), 'the page lock is released').toBe(false)
    })
  }

  test('closing the dialog closes the calendar open in it', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'closing the dialog closes the calendar open in it', browserName)
    await load(page)

    const outer = page.locator('#did')
    await section(page, 'datepicker-in-dialog').locator('[data-bs-toggle="dialog"]').click()
    await expect(outer).toHaveJSProperty('open', true)
    await outer.locator('#did-picker').click()
    await expect(calendar(page)).toBeVisible()

    await outer.locator('[data-bs-dismiss="dialog"]').click()
    await expect(outer).toHaveJSProperty('open', false)
    await expect(calendar(page), 'no calendar is left behind').toHaveCount(0)
  })

  test('popover containing a menu', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'popover containing a menu', browserName)
    await load(page)

    const stage = section(page, 'popover-with-menu')
    const trigger = stage.locator('[data-bs-toggle="popover"]')
    await trigger.click()
    const popover = page.locator('.popover')
    await expect(popover).toBeVisible()

    const toggle = popover.locator('[data-bs-toggle="menu"]')
    await toggle.click()
    const menu = popover.locator('.menu')
    await expect(menu).toHaveClass(/show/)
    expect(await onTop(menu), 'the menu is on top').toBe(true)

    // Choosing an item closes the menu and keeps the popover.
    await menu.locator('.menu-item').first().click()
    await expect(menu).not.toHaveClass(/show/)
    await expect(popover).toBeVisible()
  })

  test('popover containing a form', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'popover containing a form', browserName)
    await load(page)

    await section(page, 'popover-with-form').locator('[data-bs-toggle="popover"]').click()
    const popover = page.locator('.popover')
    await expect(popover).toBeVisible()
    const field = popover.locator('#pwf-email')
    await field.click()
    await field.fill('a@b.c')
    await expect(popover, 'typing in the field keeps the popover open').toBeVisible()
    expect(await onTop(field), 'the field is on top and takes the click').toBe(true)
  })

  for (const [name, id, kind] of [
    ['accordion in a drawer', 'accordion-in-drawer', 'drawer'],
    ['tabs in a dialog', 'tabs-in-dialog', 'dialog']
  ]) {
    test(`${name}: closing it leaves nothing behind`, async ({ page, browserName }, testInfo) => {
      markKnown(testInfo, `${name}: closing it leaves nothing behind`, browserName)
      await load(page)

      const opener = section(page, id).locator(`[data-bs-toggle="${kind}"]`)
      const outer = page.locator(`dialog.${kind}`).filter({ has: page.locator(id === 'tabs-in-dialog' ? '#tid-t-tab-0' : 'details[name="aid"]') })
      await opener.focus()
      await opener.click()
      await expect(outer).toHaveJSProperty('open', true)

      // The nested part works inside the overlay and doesn't close it.
      const control = outer.locator('summary, [role="tab"]').nth(1)
      await control.click()
      await expect(outer).toHaveJSProperty('open', true)
      expect(await onTop(control), 'the control is reachable').toBe(true)

      await page.keyboard.press('Escape')
      await expect(outer).toHaveJSProperty('open', false)
      await expect(opener).toBeFocused()
      expect(await page.evaluate(() => document.documentElement.classList.contains('dialog-open')), 'the page lock is released').toBe(false)
    })
  }
})

test.describe('compositions: a nested group acts on its own group', () => {
  test('tabs in tabs', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'tabs in tabs', browserName)
    await load(page)

    const innerOne = page.locator('#tit-in-tab-0')
    const innerTwo = page.locator('#tit-in-tab-1')
    const outerOne = page.locator('#tit-tab-0')
    const outerTwo = page.locator('#tit-tab-1')

    await innerTwo.click()
    await expect(innerTwo).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('#tit-in-pane-1')).toHaveClass(/active/)
    await expect(innerOne).toHaveAttribute('aria-selected', 'false')
    // The outer group didn't move.
    await expect(outerOne).toHaveAttribute('aria-selected', 'true')
    await expect(outerTwo).toHaveAttribute('aria-selected', 'false')
    await expect(page.locator('#tit-pane-0')).toHaveClass(/active/)
    await expect(page.locator('#tit-pane-1')).not.toHaveClass(/active/)

    // The reverse: the outer tab leaves the inner selection as it was.
    await outerTwo.click()
    await expect(page.locator('#tit-pane-1')).toHaveClass(/active/)
    await expect(page.locator('#tit-pane-0')).not.toHaveClass(/active/)
    await expect(innerTwo).toHaveAttribute('aria-selected', 'true')
    await outerOne.click()
    await expect(page.locator('#tit-in-pane-1')).toHaveClass(/active/)
  })

  test('tabs in a card in a tab pane', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'tabs in a card in a tab pane', browserName)
    await load(page)

    await page.locator('#tcp-tab-1').click()
    await expect(page.locator('#tcp-pane-1')).toHaveClass(/active/)
    await page.locator('#tcp-in-tab-1').click()
    await expect(page.locator('#tcp-in-pane-1')).toHaveClass(/active/)
    await expect(page.locator('#tcp-in-pane-0')).not.toHaveClass(/active/)
    await expect(page.locator('#tcp-tab-1')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('#tcp-pane-1')).toHaveClass(/active/)
    await expect(page.locator('#tcp-pane-0')).not.toHaveClass(/active/)
  })

  test('accordion in an accordion', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'accordion in an accordion', browserName)
    await load(page)

    const outerOne = page.locator('details[name="aia-outer"]').first()
    const outerTwo = page.locator('details[name="aia-outer"]').nth(1)
    const [innerOne, innerTwo] = await page.locator('details[name="aia-inner"]').all()

    await expect(outerOne).toHaveJSProperty('open', true)
    await expect(innerOne).toHaveJSProperty('open', true)

    // Opening the second inner item closes the first inner one only.
    await innerTwo.locator('summary').click()
    await expect(innerTwo).toHaveJSProperty('open', true)
    await expect(innerOne).toHaveJSProperty('open', false)
    await expect(outerOne).toHaveJSProperty('open', true)
    await expect(outerTwo).toHaveJSProperty('open', false)

    // Opening the second outer item closes the first outer one, and the inner
    // group keeps its own state for when it comes back.
    await outerTwo.locator('summary').first().click()
    await expect(outerTwo).toHaveJSProperty('open', true)
    await expect(outerOne).toHaveJSProperty('open', false)
    await expect(innerTwo).toHaveJSProperty('open', true)
    await outerOne.locator('summary').first().click()
    await expect(outerOne).toHaveJSProperty('open', true)
    await expect(innerTwo).toHaveJSProperty('open', true)
  })

  test('accordion in a drawer opens one item at a time', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'accordion in a drawer opens one item at a time', browserName)
    await load(page)

    await section(page, 'accordion-in-drawer').locator('[data-bs-toggle="drawer"]').click()
    const items = page.locator('#aid details[name="aid"]')
    await expect(page.locator('#aid')).toHaveJSProperty('open', true)
    await items.nth(2).locator('summary').click()
    await expect(items.nth(2)).toHaveJSProperty('open', true)
    await expect(items.nth(0)).toHaveJSProperty('open', false)
    await expect(page.locator('#aid')).toHaveJSProperty('open', true)
  })
})

test.describe('compositions: autoClose in a menu', () => {
  // The first button of each pair has autoClose 'outside', the second the default.
  for (const [name, id] of [['input group in a menu', 'input-group-in-menu']]) {
    test(`${name}: 'outside' keeps the menu open, the default closes it`, async ({ page, browserName }, testInfo) => {
      markKnown(testInfo, `${name}: autoClose`, browserName)
      await load(page)

      const stage = section(page, id)
      const toggles = stage.locator('[data-bs-toggle="menu"]')
      const outsideToggle = toggles.nth(0)
      const defaultToggle = toggles.nth(1)
      const outsideMenu = stage.locator('.menu').nth(0)
      const defaultMenu = stage.locator('.menu').nth(1)

      await outsideToggle.click()
      await expect(outsideMenu).toHaveClass(/show/)
      await outsideMenu.locator('input').click()
      await outsideMenu.locator('input').fill('abc')
      await outsideMenu.locator('.input-group-text').click()
      await expect(outsideMenu, 'a click on the field, typing and a click on the addon keep it open').toHaveClass(/show/)
      await page.locator('body').click({ position: { x: 1, y: 1 } })
      await expect(outsideMenu, 'a click outside closes it').not.toHaveClass(/show/)

      await defaultToggle.click()
      await expect(defaultMenu).toHaveClass(/show/)
      // Bootstrap ignores clicks on form controls, so the field keeps the
      // menu open even with the default; the addon is what closes it.
      await defaultMenu.locator('input').click()
      await expect(defaultMenu, 'the default keeps it open on a click in the field').toHaveClass(/show/)
      await defaultMenu.locator('.input-group-text').click()
      await expect(defaultMenu, 'the default closes on a click inside').not.toHaveClass(/show/)
    })
  }

  test('form in a menu: switch and range keep it open, Escape closes it', async ({ page, browserName }, testInfo) => {
    markKnown(testInfo, 'form in a menu', browserName)
    await load(page)

    const stage = section(page, 'form-in-menu')
    const toggle = stage.locator('[data-bs-toggle="menu"]')
    const menu = stage.locator('.menu')
    await toggle.focus()
    await toggle.click()
    await expect(menu).toHaveClass(/show/)

    await menu.locator('#fim-email').fill('a@b.c')
    await menu.locator('label[for="fim-switch"]').click()
    await expect(menu.locator('#fim-switch')).toBeChecked()
    await menu.locator('#fim-range').focus()
    await page.keyboard.press('ArrowRight')
    await expect(menu, 'using the controls keeps the menu open').toHaveClass(/show/)

    await page.keyboard.press('Escape')
    await expect(menu).not.toHaveClass(/show/)
    await expect(toggle).toBeFocused()
  })
})
