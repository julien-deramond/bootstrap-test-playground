// The toolbar's Text size and Zoom controls (public/playground-prefs.js,
// src/js/toolbar.js): the URL overrides, the panel's radios, the pill, the
// link the toolbar copies and Reset. The toolbar and the page switcher keep
// their size when the page zooms, or a fixed pill would leave the screen.
import { expect, test } from '@playwright/test'

const URL = '/kitchen-sink/components-button.html'

const rootSize = page => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
const toolbar = page => page.locator('#playground-toolbar')

async function load(page, params = '') {
  await page.goto(`${URL}?freeze&${params}`)
  await page.waitForFunction(() => window.bootstrap && document.getElementById('playground-toolbar'))
}

test('?fs sets the root font size and ignores a value that is not a preset', async ({ page }) => {
  await load(page)
  expect(await rootSize(page)).toBe('16px')

  await load(page, 'fs=200')
  expect(await rootSize(page)).toBe('32px')

  await load(page, 'fs=62.5')
  expect(await rootSize(page)).toBe('10px')

  await load(page, 'fs=300')
  expect(await rootSize(page)).toBe('16px')
})

test('?zoom zooms the page but not the toolbar', async ({ page }) => {
  await load(page)
  // The pill grows with its summary text, so measure its home link.
  const plain = await toolbar(page).getByRole('link', { name: 'All pages' }).boundingBox()
  const buttonHeight = await page.locator('.btn').first().evaluate(element => element.getBoundingClientRect().height)

  await load(page, 'zoom=150')
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1.5')
  const zoomed = await toolbar(page).getByRole('link', { name: 'All pages' }).boundingBox()
  expect(zoomed.width).toBeCloseTo(plain.width, 0)
  expect(zoomed.height).toBeCloseTo(plain.height, 0)
  const zoomedButton = await page.locator('.btn').first().evaluate(element => element.getBoundingClientRect().height)
  expect(zoomedButton / buttonHeight).toBeCloseTo(1.5, 1)
  // The pill stays on screen.
  const viewport = page.viewportSize()
  expect(zoomed.x + zoomed.width).toBeLessThanOrEqual(viewport.width)
  expect(zoomed.y + zoomed.height).toBeLessThanOrEqual(viewport.height)
})

test('the panel sets both, the pill says so, and Reset clears them', async ({ page }) => {
  await load(page)
  await toolbar(page).getByRole('button', { name: /^Playground settings/ }).click()
  const panel = toolbar(page).locator('dialog')
  await panel.getByRole('group', { name: 'Text size' }).getByText('200%', { exact: true }).click()
  await panel.getByRole('group', { name: 'Zoom' }).getByText('125%', { exact: true }).click()

  expect(await rootSize(page)).toBe('32px')
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1.25')
  await expect(toolbar(page).locator('.summary')).toHaveAccessibleName(/200% text · 125% zoom/)
  expect(await page.evaluate(() => window.playgroundPrefs.read())).toMatchObject({ fontSize: '200', zoom: '125' })

  await panel.getByRole('button', { name: 'Reset' }).click()
  expect(await rootSize(page)).toBe('16px')
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1')
  await expect(toolbar(page).locator('.summary')).not.toHaveAccessibleName(/text|zoom/)
})

test('a saved choice applies on the next page, and a URL override wins for one view', async ({ page }) => {
  await load(page)
  await page.evaluate(() => window.playgroundPrefs.save({ fontSize: '150' }))
  await load(page)
  expect(await rootSize(page)).toBe('24px')

  await load(page, 'fs=125')
  expect(await rootSize(page)).toBe('20px')
  expect(await page.evaluate(() => window.playgroundPrefs.read().fontSize)).toBe('150')
})

test('the home page keeps Bootstrap defaults whatever the preferences', async ({ page }) => {
  await page.goto('/?fs=200&zoom=200')
  expect(await rootSize(page)).toBe('16px')
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1')
})
