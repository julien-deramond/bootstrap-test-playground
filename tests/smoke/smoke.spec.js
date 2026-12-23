// Interaction smoke tests: for every Bootstrap JavaScript component, open it
// on its kitchen sink page, check its state, walk its keyboard paths, close
// it, and check that the expected `*.bs.*` events fired and nothing is left
// stuck (focus, scroll lock, an open dialog).
//
// Every scenario runs against the working copy and every config: a config
// must never break behavior. A `dist` variant runs the working copy with
// Bootstrap's prebuilt files (`?css=dist&js=dist`), what users install. Pages load with `?chrome=0&freeze`, so
// transitions are off and `shown`/`hidden` fire right away.
//
// SMOKE_SCOPE, which `npm run test-scope` prints and smoke.yml sets on pull
// requests, limits the run to what changed: the working copy and dist on every
// scenario, the changed configs on every scenario, and the scenarios whose
// page changed with every config. Without it, everything runs.
//
// Known upstream bugs are listed in known-issues.js: their scenario is marked
// `test.fail()`, so Playwright reports it when it starts passing. The suite
// runs in each engine (`smoke`, `smoke-firefox`, `smoke-webkit`), and an
// entry can be limited to some of them.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { loadEnv } from 'vite'
import { bootstrapSource } from '../../scripts/lib/bootstrap.mjs'
import { configDir, root } from '../../scripts/lib/configs.mjs'
import { listReproductions } from '../../scripts/lib/export-issue.mjs'
import { readReproductionMeta } from '../../scripts/lib/repro-status.mjs'
import { renderTemplate, writeReproduction } from '../../scripts/lib/reproduction.mjs'
import {
  PAGES, PARTIALS, VARIANTS, clearEvents, events, expectEvents, first, inScope, known, knownFor, leftOut, load, tabsToControls
} from './shared.js'

// What a closed overlay could leave behind: open dialogs (some docs examples
// render one open), a scroll lock, inert content.
const overlayState = page => page.evaluate(() => ({
  openDialogs: document.querySelectorAll('dialog[open]').length,
  htmlOverflow: getComputedStyle(document.documentElement).overflow,
  bodyOverflow: getComputedStyle(document.body).overflow,
  inert: document.querySelectorAll('[inert]').length
}))

async function expectNothingStuck(page, before) {
  expect(await overlayState(page), 'nothing left stuck').toEqual(before)
}

// Marks the element a locator matches now, so a locator whose selector stops
// matching after an interaction (`[aria-pressed="false"]`) keeps pointing at it.
async function pin(page, locator, name) {
  await locator.evaluate((element, value) => {
    element.dataset.smoke = value
  }, name)
  return page.locator(`[data-smoke="${name}"]`)
}

// '' when the tab order overlay draws its stop `index` over `selector` (the
// focused element by default), else where both are. The page may still be
// scrolling to the control (the overlay only draws the boxes in the viewport,
// a frame later), so both are measured together on every attempt, and
// sub-pixel text widths differ slightly between them in WebKit.
const drawnOver = (layer, index, selector) => layer.evaluate((layer, [index, selector]) => {
  const target = selector ? document.querySelector(selector) : document.activeElement
  const box = layer.querySelector(`.box[data-index="${index}"]`)
  const rect = element => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return {
      left, top, width, height
    }
  }

  if (box && target && Object.entries(rect(target)).every(([key, value]) => Math.abs(rect(box)[key] - value) < 0.5)) {
    return ''
  }

  const where = element => Object.values(rect(element)).map(value => Math.round(value * 10) / 10).join(', ')
  const name = target ? `${target.localName}${target.id ? `#${target.id}` : ''} at ${where(target)}` : 'nothing'
  return `${name}, box ${box ? `at ${where(box)}` : 'not drawn'}`
}, [index, selector])

// In the page, given the element focused before Tab: whether Tab went from a
// radio without a name past the next one of the same form. Marks that radio
// `data-skipped-radio` and scrolls it into view.
function skipsUnnamedRadio(from) {
  const unnamed = element => element?.matches?.('input[type="radio"]:not([name]), input[type="radio"][name=""]')
  if (!unnamed(from)) {
    return false
  }

  const to = document.activeElement
  const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  // Focus left the page's stops: Tab wrapped around, or went to the browser.
  const end = !to || to === document.body || !follows(from, to)
  const skipped = [...document.querySelectorAll('input[type="radio"]')].find(radio =>
    unnamed(radio) && radio.form === from.form && follows(from, radio) && (end || follows(radio, to)) &&
    !radio.disabled && radio.tabIndex >= 0 && !radio.closest('[inert]') && radio.checkVisibility({ visibilityProperty: true }))
  if (!skipped) {
    return false
  }

  skipped.dataset.skippedRadio = ''
  skipped.scrollIntoView({ block: 'center' })
  return true
}

const SCENARIOS = {
  async dialog(page) {
    await load(page, PAGES.dialog, page.config)
    const trigger = first(page, '[data-bs-toggle="dialog"][data-bs-target]')
    const dialog = page.locator(await trigger.getAttribute('data-bs-target'))
    const before = await overlayState(page)

    await trigger.click()
    await expect(dialog).toHaveAttribute('open', '')
    await expectEvents(page, ['show.bs.dialog', 'shown.bs.dialog'])
    await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true)

    await clearEvents(page)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toHaveAttribute('open')
    await expectEvents(page, ['hide.bs.dialog', 'hidden.bs.dialog'])
    await expect(trigger).toBeFocused()
    await expectNothingStuck(page, before)
  },

  async drawer(page) {
    await load(page, PAGES.drawer, page.config)
    const trigger = first(page, '[data-bs-toggle="drawer"][data-bs-target]')
    const drawer = page.locator(await trigger.getAttribute('data-bs-target'))
    // The docs render some drawers open, and opening a drawer closes the one
    // already open (on purpose). Close them first, for a clean baseline.
    await page.evaluate(() => {
      for (const element of document.querySelectorAll('dialog.drawer[open]')) {
        window.bootstrap.Drawer.getOrCreateInstance(element).hide()
      }
    })
    await expect(page.locator('dialog.drawer[open]')).toHaveCount(0)
    await clearEvents(page)
    const before = await overlayState(page)

    await trigger.click()
    await expect(drawer).toHaveAttribute('open', '')
    await expectEvents(page, ['show.bs.drawer', 'shown.bs.drawer'])

    await clearEvents(page)
    await page.keyboard.press('Escape')
    await expect(drawer).not.toHaveAttribute('open')
    await expectEvents(page, ['hide.bs.drawer', 'hidden.bs.drawer'])
    await expect(trigger).toBeFocused()
    await expectNothingStuck(page, before)
  },

  async menu(page) {
    await load(page, PAGES.menu, page.config)
    const toggle = first(page, '[data-bs-toggle="menu"]')
    const menu = toggle.locator('xpath=following-sibling::*[contains(concat(" ", @class, " "), " menu ")][1]')

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(menu).toBeVisible()
    await expectEvents(page, ['show.bs.menu', 'shown.bs.menu'])

    await page.keyboard.press('ArrowDown')
    const items = menu.locator('.menu-item:not(.disabled, :disabled)')
    await expect.poll(() => items.evaluateAll(list => list.indexOf(document.activeElement))).toBeGreaterThanOrEqual(0)
    const firstFocused = await items.evaluateAll(list => list.indexOf(document.activeElement))
    await page.keyboard.press('ArrowDown')
    await expect.poll(() => items.evaluateAll(list => list.indexOf(document.activeElement))).not.toBe(firstFocused)
    await page.keyboard.press('End')
    await expect.poll(() => items.evaluateAll(list => list.indexOf(document.activeElement) === list.length - 1)).toBe(true)
    await page.keyboard.press('Home')
    await expect.poll(() => items.evaluateAll(list => list.indexOf(document.activeElement))).toBe(0)

    await clearEvents(page)
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(menu).toBeHidden()
    await expectEvents(page, ['hide.bs.menu', 'hidden.bs.menu'])
    await expect(toggle).toBeFocused()
  },

  async tooltip(page) {
    await load(page, PAGES.tooltip, page.config)
    const trigger = first(page, '[data-bs-toggle="tooltip"]')

    await trigger.focus()
    const tooltip = page.locator('.tooltip')
    await expect(tooltip).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-describedby', /.+/)
    await expectEvents(page, ['show.bs.tooltip', 'inserted.bs.tooltip', 'shown.bs.tooltip'])

    await clearEvents(page)
    await page.keyboard.press('Escape')
    await expect(tooltip).toHaveCount(0)
    await expectEvents(page, ['hide.bs.tooltip', 'hidden.bs.tooltip'])
  },

  async popover(page) {
    await load(page, PAGES.popover, page.config)
    const trigger = first(page, '[data-bs-toggle="popover"]')

    await trigger.click()
    const popover = page.locator('.popover')
    await expect(popover).toBeVisible()
    await expectEvents(page, ['show.bs.popover', 'inserted.bs.popover', 'shown.bs.popover'])

    await clearEvents(page)
    await trigger.click()
    await expect(popover).toHaveCount(0)
    await expectEvents(page, ['hide.bs.popover', 'hidden.bs.popover'])
  },

  async collapse(page) {
    await load(page, PAGES.collapse, page.config)
    const toggle = first(page, '[data-bs-toggle="collapse"]')
    const target = page.locator(await toggle.getAttribute('data-bs-target') ?? await toggle.getAttribute('href'))

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(target).toHaveClass(/\bshow\b/)
    await expect(target).toBeVisible()
    await expectEvents(page, ['show.bs.collapse', 'shown.bs.collapse'])

    await clearEvents(page)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(target).toBeHidden()
    await expectEvents(page, ['hide.bs.collapse', 'hidden.bs.collapse'])
  },

  async tab(page) {
    await load(page, PAGES.tab, page.config)
    const tablist = first(page, '[role="tablist"]:has([data-bs-toggle="tab"])')
    const tabs = tablist.locator('[data-bs-toggle="tab"]:not(.disabled, :disabled)')
    const selected = () => tabs.evaluateAll(list => list.findIndex(tab => tab.getAttribute('aria-selected') === 'true'))

    await tabs.nth(1).click()
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
    const pane = page.locator(await tabs.nth(1).getAttribute('data-bs-target'))
    await expect(pane).toHaveClass(/\bactive\b/)
    await expect(pane).toBeVisible()
    await expectEvents(page, ['hide.bs.tab', 'show.bs.tab', 'hidden.bs.tab', 'shown.bs.tab'])

    await page.keyboard.press('ArrowRight')
    await expect.poll(selected).toBe(2 % await tabs.count())
    await page.keyboard.press('Home')
    await expect.poll(selected).toBe(0)
    await page.keyboard.press('End')
    await expect.poll(selected).toBe(await tabs.count() - 1)
  },

  async carousel(page) {
    await load(page, PAGES.carousel, page.config)
    const carousel = first(page, '.carousel:has([data-bs-slide="next"])')
    const active = () => carousel.locator('.carousel-item').evaluateAll(list => list.findIndex(item => item.classList.contains('active')))
    const before = await active()

    await carousel.locator('[data-bs-slide="next"]').first().click()
    await expectEvents(page, ['slide.bs.carousel', 'slid.bs.carousel'])
    await expect.poll(active).not.toBe(before)

    await clearEvents(page)
    await carousel.locator('[data-bs-slide="prev"]').first().click()
    await expectEvents(page, ['slide.bs.carousel', 'slid.bs.carousel'])
    await expect.poll(active).toBe(before)
  },

  async toast(page) {
    await load(page, PAGES.toast, page.config)
    const toast = page.locator('#liveToast')

    await page.locator('#liveToastBtn').click()
    await expect(toast).toBeVisible()
    await expectEvents(page, ['show.bs.toast', 'shown.bs.toast'])

    await clearEvents(page)
    await toast.locator('[data-bs-dismiss="toast"]').click()
    await expect(toast).toBeHidden()
    await expectEvents(page, ['hide.bs.toast', 'hidden.bs.toast'])
  },

  async alert(page) {
    await load(page, PAGES.alert, page.config)
    const alert = first(page, '.alert:has([data-bs-dismiss="alert"])')
    const count = await page.locator('.alert').count()

    await alert.locator('[data-bs-dismiss="alert"]').click()
    await expectEvents(page, ['close.bs.alert', 'closed.bs.alert'])
    await expect(page.locator('.alert')).toHaveCount(count - 1)
  },

  async button(page) {
    await load(page, PAGES.button, page.config)
    const button = await pin(page, first(page, '[data-bs-toggle="button"][aria-pressed="false"]'), 'button')

    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toHaveClass(/\bactive\b/)
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect(button).not.toHaveClass(/\bactive\b/)
  },

  async toggler(page) {
    await load(page, PAGES.toggler, page.config)
    const toggler = first(page, '[data-bs-toggle="toggler"][data-bs-attribute="class"]')
    const value = await toggler.getAttribute('data-bs-value')

    await toggler.click()
    await expect(toggler).toHaveClass(new RegExp(`\\b${value}\\b`))
    await expectEvents(page, ['toggle.bs.toggler', 'toggled.bs.toggler'])
    await toggler.click()
    await expect(toggler).not.toHaveClass(new RegExp(`\\b${value}\\b`))
  },

  async scrollspy(page) {
    await load(page, PAGES.scrollspy, page.config)
    const spy = first(page, '[data-bs-spy="scroll"]')
    const nav = page.locator(await spy.getAttribute('data-bs-target'))

    await spy.evaluate(element => element.scrollTo({ top: element.scrollHeight, behavior: 'instant' }))
    await expectEvents(page, ['activate.bs.scrollspy'])
    const links = nav.locator('a[href^="#"]')
    await expect.poll(() => links.evaluateAll(list => list.findLastIndex(link => link.classList.contains('active')))).toBeGreaterThan(0)
  },

  async combobox(page) {
    await load(page, PAGES.combobox, page.config)
    // The button toggle: the first examples are editable fields now.
    const toggle = first(page, 'button[data-bs-toggle="combobox"]:not([data-bs-search], [data-bs-multiple], :disabled)')
    const value = toggle.locator('.combobox-value')

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expectEvents(page, ['show.bs.combobox', 'shown.bs.combobox'])

    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expectEvents(page, ['change.bs.combobox'])
    await expect(value).not.toHaveText(await toggle.getAttribute('data-bs-placeholder'))

    await clearEvents(page)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expectEvents(page, ['hide.bs.combobox', 'hidden.bs.combobox'])
  },

  async datepicker(page) {
    await load(page, PAGES.datepicker, page.config)
    // An input that opens on a click: the first examples open from a button.
    const input = first(page, 'input[data-bs-toggle="datepicker"]:not([data-bs-show-on-focus="false"])')

    await input.click()
    await expectEvents(page, ['show.bs.datepicker', 'shown.bs.datepicker'])
    const calendar = page.locator('[data-vc="calendar"]').filter({ visible: true })
    await expect(calendar.first()).toBeVisible()

    await clearEvents(page)
    await page.keyboard.press('Escape')
    await expectEvents(page, ['hide.bs.datepicker', 'hidden.bs.datepicker'])
  },

  async otp(page) {
    await load(page, PAGES.otp, page.config)
    const otp = first(page, '[data-bs-otp]')
    const length = await otp.locator('.otp-slot').count() || 6

    await otp.locator('input').first().focus()
    await page.keyboard.type('123456789'.slice(0, length))
    await expect.poll(async () => (await events(page)).some(type => type.startsWith('complete.'))).toBe(true)
  },

  // Multiple selections as chips, on the free-entry field: Chips became part of
  // Combobox in twbs/bootstrap#43300.
  async chips(page) {
    await load(page, PAGES.chips, page.config)
    const field = first(page, '[data-bs-toggle="combobox"][data-bs-multiple="true"][data-bs-allow-custom="true"]')
    const input = field.locator('input').first()
    const chips = field.locator('.chip')
    const count = await chips.count()

    await input.fill('Smoke')
    await input.press('Enter')
    await expectEvents(page, ['add.bs.combobox'])
    await expect(chips).toHaveCount(count + 1)

    // The first Backspace highlights the last chip and focuses it; the second
    // one, on the chip, removes it.
    await clearEvents(page)
    await input.press('Backspace')
    await page.keyboard.press('Backspace')
    await expectEvents(page, ['remove.bs.combobox'])
    await expect(chips).toHaveCount(count)
  },

  async strength(page) {
    await load(page, PAGES.strength, page.config)
    const input = first(page, '.bd-example:has([data-bs-strength]) input[type="password"]')

    await input.fill('a')
    await input.fill('Tr0ub4dor&3-horse-battery')
    await expect.poll(async () => (await events(page)).some(type => type.startsWith('strengthChange.'))).toBe(true)
  },

  async range(page) {
    await load(page, PAGES.range, page.config)
    const input = first(page, '.form-range-input')
    const fill = () => input.evaluate(element => element.closest('.form-range').style.getPropertyValue('--bs-range-fill') || element.style.getPropertyValue('--bs-range-fill'))
    const before = await fill()

    await input.focus()
    await page.keyboard.press('End')
    await expect.poll(fill).not.toBe(before)
    await expect.poll(async () => (await events(page)).some(type => type.startsWith('changed.'))).toBe(true)
  }
}

for (const { name: variant, params } of VARIANTS) {
  test.describe(variant, () => {
    for (const [name, scenario] of Object.entries(SCENARIOS).filter(([name]) => inScope(variant, name))) {
      test(name, async ({ page, browserName }) => {
        const [issue] = knownFor(known.filter(entry => entry.scenario === name), variant, browserName)
        test.skip(leftOut(variant, name), `${variant} doesn't load the ${PARTIALS[name]} partial`)
        test.fail(Boolean(issue), issue && `known upstream bug #${issue.issue}`)
        page.config = params
        await scenario(page)
      })
    }
  })
}

// pages/js-api.html drives every component from JavaScript, with the working
// copy's JavaScript and with Bootstrap's dist (`?js=dist`), whatever the scope:
// a config doesn't change the API. The page logs each call, what it returned
// and every `*.bs.*` event in its section, as `data-entry` values like
// `show()`, `show.bs.dialog`, `show.bs.dialog prevented` or `show() resolved`.
const JS_API = {
  url: '/pages/js-api.html',
  variants: [
    { name: 'working', params: 'config=working' },
    { name: 'dist', params: 'config=working&js=dist' }
  ]
}

// Which source an option should come from, by precedence case: Bootstrap
// merges the defaults, then data-bs-config, then the data-bs-* attributes,
// then the options passed in JavaScript, the latest winning.
// getOrCreateInstance(element, options) ignores the options when the element
// already has an instance (created from data-bs-config here), and uses them
// once dispose() has removed it.
const PRECEDENCE = {
  default: 'default',
  config: 'config',
  'config-attribute': 'attribute',
  'attribute-js': 'js',
  all: 'js',
  existing: 'config',
  disposed: 'js'
}

// The components whose option the page checks. Alert, Button and Tab have none.
const WITH_OPTIONS = ['carousel', 'chips', 'collapse', 'combobox', 'datepicker', 'dialog', 'drawer', 'menu', 'nav-overflow', 'otp-input', 'popover', 'range', 'scrollspy', 'strength', 'toast', 'toggler', 'tooltip']

async function loadJsApi(page, params) {
  await page.goto(`${JS_API.url}?${params}&chrome=0&freeze`)
  await page.waitForFunction(() => document.documentElement.dataset.jsApi === 'ready')
}

// Drives one section of the page. Each step clears the log, then clicks a
// button or runs an action, and returns what got logged: calls, and the events
// of the component's own namespace (a combobox's inner menu logs `*.bs.menu`
// events too). The page's buttons get a dispatched click, without pointer or
// focus, which would count as a click outside a menu, a datepicker or a
// tooltip: these steps test the API.
function jsApiSection(page, key, namespace) {
  const section = page.locator(`[data-jsapi="${key}"]`)
  const own = entry => !entry.includes('.bs.') || entry.replace(/ prevented$/, '').endsWith(`.bs.${namespace}`)
  const entries = () => section.locator('[data-jsapi-log] li').evaluateAll(items => items.map(item => item.dataset.entry))
  const clear = () => section.locator('[data-jsapi-log] ol').evaluate(list => list.replaceChildren())

  return {
    section,
    copy: selector => section.locator(`[data-jsapi-copies] ${selector}`).first(),
    cancelNext: () => section.locator('[data-jsapi-panel] input[type="checkbox"]').check(),
    // Clicks the button named `label` (or runs `action`), then waits for the
    // log to read `expected`: calls and events, or calls only with
    // `{ calls: true }`, for steps whose events depend on the component
    // (a constructor that updates the component may fire some).
    async step(labelOrAction, expected, { calls = false } = {}) {
      await clear()
      await (typeof labelOrAction === 'function' ?
        labelOrAction() :
        section.locator('[data-jsapi-panel] button').getByText(labelOrAction, { exact: true }).dispatchEvent('click'))
      const keep = entry => (calls ? !entry.includes('.bs.') : own(entry))
      await expect.poll(async () => (await entries()).filter(keep), { message: `log after ${labelOrAction}`, timeout: 3000 }).toEqual(expected)
    }
  }
}

// What each component's own flow expects, after the shared instance checks.
// `show` and `hide` components go through show(), hide(), a canceled show(),
// dispose() and a show() that re-creates the instance (its events must fire
// once), then the data API on a copy mounted after load.
const SHOW_HIDE = {
  collapse: { trigger: copy => copy('[data-bs-toggle="collapse"]').click() },
  combobox: { trigger: copy => copy('[data-bs-toggle="combobox"]').click() },
  datepicker: { trigger: copy => copy('[data-bs-toggle="datepicker"]').click() },
  dialog: { trigger: copy => copy('[data-bs-toggle="dialog"]').click() },
  drawer: { trigger: copy => copy('[data-bs-toggle="drawer"]').click() },
  menu: { trigger: copy => copy('[data-bs-toggle="menu"]').click() },
  popover: { inserted: true, trigger: copy => copy('[data-bs-toggle="popover"]').click() },
  toast: {},
  tooltip: { inserted: true, trigger: copy => copy('[data-bs-toggle="tooltip"]').focus() }
}

const FLOWS = {
  ...Object.fromEntries(Object.entries(SHOW_HIDE).map(([key, { inserted, trigger }]) => [key, async api => {
    const shown = [`show.bs.${key}`, ...(inserted ? [`inserted.bs.${key}`] : []), `shown.bs.${key}`]
    const hidden = [`hide.bs.${key}`, `hidden.bs.${key}`]
    await api.step('show()', ['show()', ...shown, 'show() resolved'])
    await api.step('hide()', ['hide()', ...hidden, 'hide() resolved'])
    await api.cancelNext()
    await api.step('show()', ['show()', `show.bs.${key} prevented`, 'show() resolved'])
    await expect(api.section.locator('[data-jsapi-panel] input[type="checkbox"]')).not.toBeChecked()
    await api.step('dispose()', ['dispose()'])
    await api.step('show()', ['getOrCreateInstance() → new instance', 'show()', ...shown, 'show() resolved'])
    await api.step('hide()', ['hide()', ...hidden, 'hide() resolved'])
    if (trigger) {
      await api.step('Mount a copy', [expect.stringMatching(/^mounted #api-[\w-]+-copy1$/)])
      await api.step(() => trigger(api.copy), shown)
    }
  }])),

  async alert(api) {
    await api.cancelNext()
    await api.step('close()', ['close()', 'close.bs.alert prevented', 'close() resolved'])
    await api.step('close()', ['close()', 'close.bs.alert', 'closed.bs.alert', 'close() resolved'])
    await expect(api.section.locator('#api-alert')).toHaveCount(0)
    await api.step('Mount a copy', ['mounted #api-alert-copy1'])
    await api.step(() => api.copy('[data-bs-dismiss="alert"]').click(), ['close.bs.alert', 'closed.bs.alert'])
  },

  async button(api) {
    await api.step('toggle()', ['toggle()'])
    await expect(api.section.locator('#api-button')).toHaveAttribute('aria-pressed', 'true')
  },

  async carousel(api) {
    await api.step('next()', ['next()', 'slide.bs.carousel', 'slid.bs.carousel'])
    await api.cancelNext()
    await api.step('next()', ['next()', 'slide.bs.carousel prevented'])
    await api.step('Mount a copy', ['mounted #api-carousel-copy1'])
    await api.step(() => api.copy('[data-bs-slide="next"]').click(), ['slide.bs.carousel', 'slid.bs.carousel'])
  },

  async chips(api) {
    await api.step('add("Smoke")', ['add("Smoke")', 'add.bs.combobox', 'change.bs.combobox', 'add("Smoke") → span.chip'])
    await api.step('remove("Smoke")', ['remove("Smoke")', 'remove.bs.combobox', 'change.bs.combobox', 'remove("Smoke") → true'])
    await api.cancelNext()
    await api.step('add("Smoke")', ['add("Smoke")', 'add.bs.combobox prevented', 'add("Smoke") → null'])
  },

  async 'otp-input'(api) {
    await api.step('setValue("123456")', ['setValue("123456")', 'complete.bs.otpInput'])
    await api.step('getValue()', ['getValue()', 'getValue() → "123456"'])
  },

  async range(api) {
    await api.step('update()', ['update()', 'changed.bs.range'])
  },

  async tab(api) {
    const tab = ['hide.bs.tab', 'show.bs.tab', 'hidden.bs.tab', 'shown.bs.tab']
    await api.step('show()', ['show()', ...tab, 'show() resolved'])
    await api.step(() => api.section.locator('#api-tab-home').click(), tab)
    await api.cancelNext()
    await api.step('show()', ['show()', 'hide.bs.tab', 'show.bs.tab prevented', 'show() resolved'])
    await expect(api.section.locator('#api-tab-home')).toHaveAttribute('aria-selected', 'true')
    await api.step('Mount a copy', ['mounted #api-tab-profile-copy1'])
    await api.step(() => api.copy('#api-tab-profile-copy1').click(), tab)
  },

  async toggler(api) {
    await api.step('toggle()', ['toggle()', 'toggle.bs.toggler', 'toggled.bs.toggler'])
    await api.cancelNext()
    await api.step('toggle()', ['toggle()', 'toggle.bs.toggler prevented'])
    await api.step('Mount a copy', ['mounted #api-toggler-copy1'])
    await api.step(() => api.copy('[data-bs-toggle="toggler"]').click(), ['toggle.bs.toggler', 'toggled.bs.toggler'])
  }
}

// Each section's event namespace, `Component.NAME`.
// Chips are Combobox's multiple selections since twbs/bootstrap#43300.
const NAMESPACES = { chips: 'combobox', 'nav-overflow': 'navoverflow', 'otp-input': 'otpInput' }

test.describe('js-api', () => {
  for (const { name: variant, params } of JS_API.variants) {
    test.describe(variant, () => {
      for (const key of WITH_OPTIONS) {
        test(`precedence ${key}`, async ({ page, browserName }) => {
          const [issue] = knownFor(known.filter(entry => entry.scenario === `js-api precedence ${key}`), variant, browserName)
          test.fail(Boolean(issue), issue && `known upstream bug #${issue.issue}`)
          await loadJsApi(page, params)
          const row = page.locator(`#precedence-checks tr[data-component="${key}"]`)
          const sources = await row.evaluate(element => ({ ...element.dataset }))
          const actual = await row.locator('td[data-case]').evaluateAll(cells => Object.fromEntries(cells.map(cell => [cell.dataset.case, cell.dataset.actual])))
          const expected = Object.fromEntries(Object.entries(PRECEDENCE).map(([id, source]) => [id, sources[source]]))
          expect(actual, `${key}: ${JSON.stringify(sources)}`).toEqual(expected)
        })
      }

      // Every component: dispose() removes the instance, getOrCreateInstance()
      // makes a new one, and markup mounted after load has none until then.
      // Then the component's own flow, if any.
      for (const key of ['alert', 'button', 'carousel', 'chips', 'collapse', 'combobox', 'datepicker', 'dialog', 'drawer', 'menu', 'nav-overflow', 'otp-input', 'popover', 'range', 'scrollspy', 'strength', 'tab', 'toast', 'toggler', 'tooltip']) {
        test(`api ${key}`, async ({ page, browserName }) => {
          const [issue] = knownFor(known.filter(entry => entry.scenario === `js-api ${key}`), variant, browserName)
          test.fail(Boolean(issue), issue && `known upstream bug #${issue.issue}`)
          await loadJsApi(page, params)
          const api = jsApiSection(page, key, NAMESPACES[key] ?? key)

          const calls = { calls: true }
          await api.step('getOrCreateInstance()', [expect.stringMatching(/^getOrCreateInstance\(\) → (existing|new) instance$/)], calls)
          await api.step('dispose()', ['dispose()'], calls)
          await api.step('getInstance()', ['getInstance() → null'], calls)
          await api.step('getOrCreateInstance()', ['getOrCreateInstance() → new instance'], calls)
          await api.step('getOrCreateInstance()', ['getOrCreateInstance() → existing instance'], calls)
          await FLOWS[key]?.(jsApiSection(page, key, NAMESPACES[key] ?? key))
        })
      }

      // A copy mounted after load has no instance until something creates
      // one, components that initialize on load included.
      test('mounted copies', async ({ page }) => {
        await loadJsApi(page, params)
        for (const key of await page.locator('[data-jsapi]').evaluateAll(sections => sections.map(section => section.dataset.jsapi))) {
          const api = jsApiSection(page, key, NAMESPACES[key] ?? key)
          const calls = { calls: true }
          await api.step('Mount a copy', [expect.stringMatching(/^mounted #api-[\w-]+-copy1$/)], calls)
          await api.step('getInstance()', ['getInstance() → null'], calls)
          await api.step('getOrCreateInstance()', ['getOrCreateInstance() → new instance'], calls)
        }
      })
    })
  }
})

// The playground's own configurator, once per engine and whatever the scope:
// open the panel, pick a config from a category, the stylesheets swap, then
// close it, reopen it with its shortcut and reset. Builds hash the
// stylesheets' URLs, so the swap shows in `pill`'s radius token.
test.describe('playground', () => {
  test('toolbar', async ({ page }) => {
    await page.goto('/kitchen-sink/components-button.html?freeze')
    await page.waitForFunction(() => window.bootstrap)

    const toolbar = page.locator('#playground-toolbar')
    const summary = toolbar.getByRole('button', { name: /^Playground settings/ })
    const panel = toolbar.getByRole('dialog', { name: 'Playground settings' })
    const styles = () => page.evaluate(() => [...document.querySelectorAll('link[data-playground-styles]')].map(link => link.href))
    const radius = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bs-radius-5'))
    const working = await styles()

    await summary.click()
    await expect(panel).toBeVisible()
    await panel.getByRole('searchbox', { name: 'Filter configs' }).fill('radius')
    await expect(panel.getByRole('group', { name: /^Typography/ })).toBeHidden()
    // The radios are visually hidden: click the label, as a user would.
    const shape = panel.getByRole('group', { name: /^Shape/ })
    const pill = shape.getByRole('radio', { name: /^pill/ })
    await shape.locator('label', { has: page.getByRole('radio', { name: /^pill/ }) }).click()
    await expect(pill).toBeChecked()
    await expect.poll(radius).toBe('2rem')
    expect(await styles()).not.toEqual(working)
    await expect(summary).toHaveAccessibleName(/pill/)

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await page.keyboard.press('Alt+Shift+P')
    await expect(panel).toBeVisible()

    await panel.getByRole('button', { name: 'Reset' }).click()
    await expect.poll(styles).toEqual(working)
    await expect.poll(radius).not.toBe('2rem')
    await expect(summary).toHaveAccessibleName('Playground settings: src/styles')
  })

  // `lang` on <html> (public/playground-prefs.js): a URL override applies
  // without saving, Auto follows the direction, a panel choice is saved and
  // applied before first paint, and Reset brings Auto back.
  test('language', async ({ page }) => {
    const lang = () => page.evaluate(() => document.documentElement.lang)
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('bootstrap-playground') ?? '{}').lang)

    await page.goto('/kitchen-sink/components-button.html?freeze&lang=ja')
    await page.waitForFunction(() => window.bootstrap)
    expect(await lang()).toBe('ja')
    expect(await saved()).toBeUndefined()

    await page.goto('/kitchen-sink/components-button.html?freeze&dir=rtl')
    await page.waitForFunction(() => window.bootstrap)
    expect(await lang()).toBe('ar')

    const toolbar = page.locator('#playground-toolbar')
    const summary = toolbar.getByRole('button', { name: /^Playground settings/ })
    const panel = toolbar.getByRole('dialog', { name: 'Playground settings' })
    await summary.click()
    await panel.getByRole('group', { name: 'Direction' }).locator('label', { hasText: 'LTR' }).click()
    await expect.poll(lang).toBe('en')

    await panel.getByRole('group', { name: 'Language' }).locator('label', { hasText: 'he' }).click()
    await expect(panel.getByRole('radio', { name: 'he, Hebrew' })).toBeChecked()
    await expect.poll(lang).toBe('he')
    expect(await saved()).toBe('he')
    await expect(summary).toHaveAccessibleName(/lang he/)

    // Saved, so the next page starts in Hebrew, before any module runs.
    await page.goto('/kitchen-sink/components-card.html?freeze')
    expect(await lang()).toBe('he')

    // The panel stays open from page to page.
    await page.waitForFunction(() => window.bootstrap)
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Reset' }).click()
    await expect.poll(lang).toBe('en')
    await expect(panel.getByRole('radio', { name: 'Auto, follows the direction' })).toBeChecked()
  })

  // `?pseudo=ar` (src/js/pseudo.js) turns every Latin word of the examples
  // into Arabic, code aside, with `lang="ar"` on each example, and the page
  // logs nothing.
  test('pseudo-localization', async ({ page }) => {
    const messages = []
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type())) {
        messages.push(message.text())
      }
    })
    page.on('pageerror', error => messages.push(error.message))

    await page.goto('/kitchen-sink/components-tooltip.html?freeze&pseudo=ar')
    await page.waitForFunction(() => window.bootstrap)
    const result = await page.evaluate(() => {
      const skip = 'code, pre, kbd, samp, script, style, svg, textarea, [data-playground-chrome]'
      const examples = [...document.querySelectorAll('.bd-example')]
      const latin = []
      let arabic = 0
      for (const example of examples) {
        const walker = document.createTreeWalker(example, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.parentElement.closest(skip)) {
            continue
          }

          latin.push(...(node.data.match(/\p{Script=Latin}+/gu) ?? []))
          arabic += (node.data.match(/\p{Script=Arabic}+/gu) ?? []).length
        }
      }

      return {
        examples: examples.length,
        arabicLang: examples.filter(example => example.lang === 'ar').length,
        dir: document.documentElement.dir,
        latin,
        arabic,
        title: document.querySelector('.bd-example [data-bs-title]')?.dataset.bsTitle.replace(/<[^>]*>/g, '')
      }
    })

    expect(result.examples).toBeGreaterThan(0)
    expect(result.arabicLang).toBe(result.examples)
    expect(result.dir).toBe('ltr')
    expect(result.latin).toEqual([])
    expect(result.arabic).toBeGreaterThan(0)
    expect(result.title).toMatch(/\p{Script=Arabic}/u)
    expect(result.title).not.toMatch(/\p{Script=Latin}/u)
    expect(messages).toEqual([])
  })

  // The config's "What it changes" list: the tokens it changes against
  // `default`, from the changes.json the build writes next to each config, and
  // only its tokens.css with the CSS from dist.
  test('what it changes', async ({ page }) => {
    await page.goto('/kitchen-sink/components-button.html?freeze&config=pill')
    await page.waitForFunction(() => window.bootstrap)

    const toolbar = page.locator('#playground-toolbar')
    await toolbar.getByRole('button', { name: /^Playground settings/ }).click()
    const panel = toolbar.getByRole('dialog', { name: 'Playground settings' })
    const toggle = panel.getByRole('button', { name: 'What pill changes' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const changes = panel.locator('#config-changes')
    await expect(changes.getByRole('status')).toContainText('Compared with default, 29 tokens changed.')
    await expect(changes.getByRole('listitem').filter({ hasText: /^--radius-1:/ })).toHaveText('--radius-1: 0.125rem → 0.5rem')

    await panel.getByRole('group', { name: 'CSS' }).locator('label', { hasText: 'Dist' }).click()
    await expect(changes.getByRole('status')).toContainText('only tokens.css applies')
    await expect(changes.getByRole('listitem')).toHaveCount(0)

    // Bootstrap's defaults have nothing to compare with.
    await panel.getByRole('button', { name: 'Reset' }).click()
    await panel.getByRole('group', { name: /^Baseline/ }).locator('label', { has: page.getByRole('radio', { name: /^default/ }) }).click()
    await expect(toggle).toBeHidden()
    await expect(changes).toBeHidden()
  })

  // Class names and tokens find the pages whose markup uses them, on the home
  // page and in the page switcher.
  test('search by class and token', async ({ page }) => {
    await page.goto('/?q=btn-subtle')
    // Reproductions that use .btn-subtle match too and can rank above the
    // component page, so look for its card instead of taking the first one.
    const card = page.locator('#results .page-card').filter({ has: page.getByRole('heading', { name: 'Button', exact: true }) })
    await expect(card.locator('.page-card-matches')).toHaveText('.btn-subtle')
    await expect(card.locator('.page-card-section')).toHaveText('Variants')

    await page.goto('/kitchen-sink/components-button.html?freeze')
    await page.waitForFunction(() => window.bootstrap)
    await page.keyboard.press('ControlOrMeta+K')
    const palette = page.locator('#playground-palette').getByRole('dialog', { name: 'Go to page' })
    await palette.getByRole('combobox').fill('--alert-padding-x')
    await expect(palette.getByRole('option').first()).toContainText('Alert')
    await expect(palette.getByRole('option').first()).toContainText('--alert-padding-x')
  })

  // Reproductions show their upstream status on the home page, from their
  // <meta name="playground-upstream">, and the sidebar filters by it.
  test('reproduction status', async ({ page }) => {
    const statuses = listReproductions().map(name => readReproductionMeta(name)?.status).filter(Boolean)
    test.skip(statuses.length === 0, 'No reproduction with an upstream status')

    await page.goto('/?group=issues')
    const cards = page.locator('#results .page-card')
    await expect(cards.locator('.page-card-repro .badge')).toHaveCount(statuses.length)

    const [status] = statuses
    const chip = page.locator('#status-filters').locator(`[data-repro-status="${status}"]`)
    await expect(chip).toContainText(String(statuses.filter(entry => entry === status).length))
    await chip.click()
    await expect(page).toHaveURL(new RegExp(`status=${status}`))
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
    await expect(cards).toHaveCount(statuses.filter(entry => entry === status).length)
    await chip.click()
    await expect(page).not.toHaveURL(/status=/)
  })

  // Every reproduction exports itself for upstream maintainers
  // (scripts/lib/export-issue.mjs): one HTML file, whose Bootstrap comes from
  // jsDelivr, served here from the local copy, and a project the toolbar posts
  // to StackBlitz, intercepted here.
  test('issue exports', async ({ page, request }) => {
    const names = listReproductions()
    test.skip(names.length === 0, 'No reproduction left in issues/')

    const bootstrap = bootstrapSource(loadEnv('production', root, ''))
    const bootstrapDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')
    await page.context().route('https://cdn.jsdelivr.net/gh/twbs/bootstrap@*/**', route => route.fulfill({
      // /gh/twbs/bootstrap@<sha>/dist/js/bootstrap.bundle.min.js → dist/js/…
      path: path.join(bootstrapDir, ...new URL(route.request().url()).pathname.split('/').slice(4))
    }))
    const posts = []
    await page.context().route('https://stackblitz.com/**', route => {
      posts.push(route.request())
      return route.fulfill({ contentType: 'text/html', body: '<title>StackBlitz</title>' })
    })

    for (const name of names) {
      const html = await (await request.get(`/issues/${name}/export.html`)).text()
      expect(html, name).toContain('/dist/js/bootstrap.bundle.min.js')
      expect(html, name).not.toMatch(/data-playground-chrome|src="[^"]*(src\/js\/main\.js|playground-prefs\.js)"/)
      const project = await (await request.get(`/issues/${name}/stackblitz.json`)).json()
      expect(Object.keys(project.files), name).toEqual(expect.arrayContaining(['index.html', 'main.js', 'main.scss', '_custom.scss', 'tokens.css', 'package.json']))
    }

    // The HTML export renders alone, with Bootstrap's styles and JavaScript.
    const [name] = names
    await page.goto(`/issues/${name}/export.html`)
    await page.waitForFunction(() => window.bootstrap)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bs-primary-base'))).not.toBe('')

    await page.goto(`/issues/${name}/?freeze`)
    await page.waitForFunction(() => window.bootstrap)
    await page.keyboard.press('Alt+Shift+P')
    const panel = page.locator('#playground-toolbar').getByRole('dialog', { name: 'Playground settings' })
    await expect(panel.getByRole('link', { name: 'Export HTML' })).toHaveAttribute('download', `bootstrap-repro-${name}.html`)
    // A page of its own posts the project: an imported reproduction's
    // Content-Security-Policy blocks forms to other sites.
    const popup = page.waitForEvent('popup')
    await panel.getByRole('link', { name: 'Open in StackBlitz' }).click()
    await expect(await popup).toHaveTitle('StackBlitz')
    expect(posts).toHaveLength(1)
    const fields = new URLSearchParams(posts[0].postData())
    expect(posts[0].method()).toBe('POST')
    expect(fields.get('project[template]')).toBe('node')
    expect(fields.get('project[files][main.scss]')).toContain('bootstrap/scss/bootstrap')
  })

  // A reproduction made with `new-issue -- --config no-shadows` records its
  // config in <meta name="playground-config">, so audit-tokens applies that
  // config's known findings to it: the tokens `$enable-shadows: false` leaves
  // unread pass without a scripts/known-tokens.mjs entry naming the page.
  // Without the tag, the same files fail. Made in a temporary folder with
  // new-issue's own steps, so the build and the other tests never see it.
  test('reproduction audited as its config', async ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'No browser involved: once is enough')
    test.setTimeout(120_000)

    const folder = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'playground-audit-')), 'pg-0')
    try {
      writeReproduction({ sourceDir: configDir('no-shadows'), targetDir: folder, html: renderTemplate('pg-0', 'no-shadows') })
      const audit = () => spawnSync(process.execPath, ['scripts/audit-tokens.mjs', folder], { cwd: root, encoding: 'utf8' })

      const recorded = audit()
      expect(recorded.stdout + recorded.stderr).toMatch(/✓ .*pg-0: 0 new/)
      expect(recorded.status).toBe(0)

      const page = path.join(folder, 'index.html')
      fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('<meta name="playground-config" content="no-shadows">', '<meta name="playground-config" content="">'))
      const unrecorded = audit()
      expect(unrecorded.stdout).toContain('--card-box-shadow')
      expect(unrecorded.status).toBe(1)
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true, force: true })
    }
  })

  // The tab order overlay (src/js/tab-order.js) numbers the tab stops in the
  // order Tab visits them: roving tabindex, disabled controls, radio groups.
  test('tab order', async ({ page, browserName }) => {
    await page.goto('/kitchen-sink/components-button.html?freeze')
    await page.waitForFunction(() => window.bootstrap)
    const toolbar = page.locator('#playground-toolbar')
    await toolbar.getByRole('button', { name: /^Playground settings/ }).click()
    const button = toolbar.getByRole('button', { name: /^Show tab order/ })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')
    const layer = page.locator('#playground-tab-order [popover]')
    await expect(layer).toHaveAttribute('data-count', /^\d+$/)
    test.skip(!await tabsToControls(page), 'Tab skips buttons and links here')

    // It stays on from page to page, in the same tab.
    for (const url of ['/kitchen-sink/components-tab.html', '/kitchen-sink/forms-radio.html']) {
      await page.goto(`${url}?freeze`)
      await page.waitForFunction(() => window.bootstrap)
      await expect(layer).toHaveAttribute('data-count', /^\d+$/)
      const count = Math.min(Number(await layer.getAttribute('data-count')), 60)
      for (let index = 1; index <= count; index++) {
        const previous = await page.evaluateHandle(() => document.activeElement)
        await page.keyboard.press('Tab')
        // WebKit's Tab never goes from a radio without a name to another one
        // of the same form: it takes them all for a single group, where HTML
        // puts each in a group of its own, as the overlay, Chromium and Firefox
        // do. Check that the overlay's stop is the radio WebKit skipped; the
        // rest of the page no longer lines up.
        if (browserName === 'webkit' && await previous.evaluate(skipsUnnamedRadio)) {
          await expect.poll(() => drawnOver(layer, index, '[data-skipped-radio]'), `tab stop ${index} of ${url}, skipped by WebKit`).toBe('')
          test.info().annotations.push({ type: 'WebKit skips unnamed radios', description: `${url}: walked ${index - 1} of ${count} stops` })
          break
        }

        await expect.poll(() => drawnOver(layer, index), `tab stop ${index} of ${url}`).toBe('')
      }
    }

    await page.keyboard.press('Alt+Shift+O')
    await expect(layer).toHaveCount(0)
  })

  // The compare view (src/js/compare.js) keeps its panes and view mode in the
  // URL: old two-pane links stay as they are, `c` and `d` add panes, and the
  // stacked modes put the second pane's frame over the first one's.
  test('compare view', async ({ page }) => {
    const query = () => new URL(page.url()).search
    const panes = page.locator('#compare-panes > .compare-pane')
    const second = panes.nth(1).locator('iframe')

    const old = '?page=%2Fkitchen-sink%2Fcomponents-button.html&a=theme%3Dlight&b=theme%3Ddark'
    await page.goto(`/compare.html${old}`)
    await expect(panes).toHaveCount(2)
    await expect(second).toHaveAttribute('src', '/kitchen-sink/components-button.html?theme=dark&embed=')
    expect(query()).toBe(old)

    await page.goto('/compare.html?page=%2Fkitchen-sink%2Fcomponents-button.html&a=theme%3Dlight&b=theme%3Dlight&c=theme%3Ddark&mode=difference')
    await expect(panes).toHaveCount(3)
    await expect(panes.nth(2)).toBeHidden()
    await expect(page.locator('#compare-mode')).toHaveValue('difference')
    await expect(page.locator('#compare-sync')).toBeDisabled()
    await expect(second).toHaveCSS('mix-blend-mode', 'difference')
    await expect(second).toHaveCSS('pointer-events', 'none')
    // Both frames fill the same box.
    expect(await second.boundingBox()).toEqual(await panes.first().locator('iframe').boundingBox())

    await page.locator('#compare-mode').selectOption('slider')
    await page.locator('#compare-split').fill('30')
    await expect(second).toHaveCSS('clip-path', 'inset(0px 0px 0px 30%)')
    expect(query()).toContain('mode=slider&split=30')

    await page.locator('#compare-mode').selectOption('side')
    await expect(panes.nth(2)).toBeVisible()
    await expect(second).toHaveCSS('mix-blend-mode', 'normal')
    await page.getByRole('button', { name: 'Add pane' }).click()
    await expect(panes).toHaveCount(4)
    expect(query()).toContain('&d=theme%3Ddark&')
    await page.getByRole('button', { name: 'Remove the bottom left pane' }).click()
    await expect(panes).toHaveCount(3)

    // Unknown values fall back to the defaults.
    await page.goto('/compare.html?mode=sideways&opacity=150&split=x')
    await expect(page.locator('#compare-mode')).toHaveValue('side')
    expect(query()).not.toMatch(/mode=|opacity=|split=/)
  })

  // Diff tokens lists the root tokens that differ between the first two panes
  // (src/js/token-diff.js). Names rather than counts, so a Bootstrap update
  // that adds or changes a token doesn't fail it.
  test('compare view diff tokens', async ({ page }) => {
    const panel = page.getByRole('region', { name: 'Token differences' })
    const status = panel.getByRole('status')
    const token = name => panel.getByRole('listitem').filter({ has: page.getByText(name, { exact: true }) })
    const compare = (a, b) => page.goto(`/compare.html?${new URLSearchParams({
      page: '/pages/dashboard.html', a, b, tokens: '1'
    })}`)

    await page.goto('/compare.html?page=/pages/dashboard.html&a=config%3Ddefault&b=config%3Dpill')
    await expect(panel).toBeHidden()
    await page.getByRole('checkbox', { name: 'Diff tokens' }).check()
    // The minified build drops the leading zeros.
    await expect(token('--radius-1')).toHaveText(/^--radius-1: 0?\.125rem → 0?\.5rem$/)
    expect(new URL(page.url()).searchParams.get('tokens')).toBe('1')

    // A preset reloads both panes. The colors keep the same light-dark().
    await page.getByRole('button', { name: 'Light / Dark', exact: true }).click()
    await expect(token('--shadow-strength')).toBeVisible()
    await expect(token('--radius-1')).toHaveCount(0)
    await expect(token('--bg-body')).toHaveCount(0)

    // Alt+Shift+T in a pane changes its color mode without a reload: dark to auto, light here.
    const second = page.locator('#compare-panes iframe').nth(1).contentFrame()
    // The shortcut comes with the toolbar, which mounts after the pane's load event.
    await expect.poll(() => second.locator('html').evaluate(() => Boolean(window.bootstrap) && !window.playgroundStarting)).toBe(true)
    await second.getByRole('link').first().press('Alt+Shift+T')
    await expect(status).toHaveText('No token differs')

    // Each pane's own prefix is left out of the names.
    for (const config of ['prefix-x', 'prefix-none']) {
      await compare('config=default', `config=${config}`)
      await expect(status).toHaveText('No token differs')
    }

    // The dist files keep `--bs-`, whatever the config.
    await compare('config=default&css=src', 'config=prefix-x&css=dist')
    await expect(status).toHaveText('No token differs')

    // `brand` removes theme colors and adds others.
    await compare('config=default', 'config=brand')
    await expect(panel.getByRole('heading', { name: 'Only in left' })).toBeVisible()
    await expect(panel.getByRole('heading', { name: 'Only in right' })).toBeVisible()
    await expect(token('--brand-base')).toBeVisible()
  })

  // The first-visit hint hides under automation: pretend to be a person.
  test('toolbar hint', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }))
    await page.goto('/kitchen-sink/components-button.html?freeze')

    const toolbar = page.locator('#playground-toolbar')
    const hint = toolbar.getByRole('note', { name: 'Playground settings' })
    const summary = toolbar.getByRole('button', { name: /^Playground settings/ })
    await expect(hint).toBeVisible()
    await expect(summary).toHaveAccessibleDescription(/Switch the config/)

    await hint.getByRole('button', { name: 'Dismiss' }).click()
    await expect(hint).toBeHidden()
    await expect(summary).not.toHaveAccessibleDescription(/Switch the config/)
    await page.reload()
    await expect(summary).toBeVisible()
    await expect(hint).toBeHidden()

    // Opening the panel counts as having seen it too.
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(hint).toBeVisible()
    await page.keyboard.press('Alt+Shift+P')
    await expect(toolbar.getByRole('dialog', { name: 'Playground settings' })).toBeVisible()
    await expect(hint).toBeHidden()
  })
})
