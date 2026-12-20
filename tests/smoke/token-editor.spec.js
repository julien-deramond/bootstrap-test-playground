// The token editor (src/js/token-editor.js): root token edits applied live by
// public/playground-prefs.js, per config, with the config's prefix, before the
// primary hue, kept across reloads until reset, counted in the pill, the
// two exports, and the token inspector's Edit hand-off. The suites run on a build, so "Save as config", which needs
// the dev server, isn't there: its endpoint is checked by hand with `npm run dev`.
import { expect, test } from '@playwright/test'

const URL = '/kitchen-sink/components-button.html'

const editor = page => page.locator('#playground-token-editor dialog')
const field = (page, token, part = 'raw') => editor(page).locator(`[data-token="${token}"] [data-part="${part}"]`)
const radius = page => page.locator('.btn').first().evaluate(element => getComputedStyle(element).borderStartStartRadius)
const inline = (page, property) => page.evaluate(name => document.documentElement.style.getPropertyValue(name), property)

async function load(page, params = '') {
  await page.goto(`${URL}?freeze&${params}`)
  await page.waitForFunction(() => window.bootstrap && document.getElementById('playground-toolbar') && !document.getElementById('playground-config-pending'))
}

async function openEditor(page, token) {
  await page.keyboard.press('Alt+Shift+KeyE')
  await expect(editor(page)).toHaveAttribute('open', '')
  await editor(page).locator('.filter').fill(token)
}

test('an edit applies live, per config, survives a reload and goes with Reset', async ({ page }) => {
  await load(page, 'config=default')
  expect(await radius(page)).not.toBe('0px')

  await openEditor(page, 'radius-5')
  await field(page, 'radius-5').fill('0')
  expect(await radius(page)).toBe('0px')
  await expect(page.locator('#playground-toolbar .summary')).toHaveAccessibleName(/default · 1 edit$/)
  // The editor isn't modal: the page stays usable.
  await page.locator('.btn').first().click()

  await load(page, 'config=default')
  expect(await radius(page)).toBe('0px')
  // The editor reopens as it was left, for the browser session.
  await expect(editor(page)).toHaveAttribute('open', '')

  // Another config has its own edits: none.
  await page.evaluate(() => window.playgroundPrefs.save({ config: 'compact' }))
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.btn')).borderStartStartRadius !== '0px')
  await page.evaluate(() => window.playgroundPrefs.save({ config: 'default' }))
  expect(await radius(page)).toBe('0px')

  await page.locator('#playground-toolbar .summary').click()
  await page.locator('#playground-toolbar dialog').getByRole('button', { name: 'Reset' }).click()
  expect(await radius(page)).not.toBe('0px')
  expect(await page.evaluate(() => window.playgroundPrefs.readEdits('default').tokens)).toEqual({})
})

test('the exports are unprefixed, and the with () block goes through the map that owns each token', async ({ page }) => {
  await load(page, 'config=default')
  await openEditor(page, 'radius-5')
  await field(page, 'radius-5').fill('0')
  await editor(page).locator('.filter').fill('primary-bg')
  await field(page, 'primary-bg').fill('var(--bs-teal-600)')

  const code = editor(page).locator('.export-code')
  await expect(code).toContainText(':root {\n  --radius-5: 0;\n  --primary-bg: var(--teal-600);\n}')
  await editor(page).locator('label', { has: page.getByRole('radio', { name: /^Sass/ }) }).click()
  await expect(code).toContainText('$radii: (\n    5: 0,\n  ),')
  // A $theme-colors entry replaces the default one whole: every key is there.
  await expect(code).toContainText('"primary": (\n      "base": var(--blue-500),')
  await expect(code).toContainText('"bg": var(--teal-600),')
  await expect(code).toContainText('"contrast": var(--white),')
  await expect(code).toContainText('#332')
})

test('values and names carry the config\'s prefix', async ({ page }) => {
  await load(page, 'config=prefix-x&theme=light')
  await openEditor(page, 'bg-body')
  await field(page, 'bg-body', 'light').fill('var(--red-100)')
  expect(await inline(page, '--x-bg-body')).toBe('light-dark(var(--x-red-100), var(--x-gray-975))')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bootstrap-playground-tokens'))['prefix-x'])).toEqual({
    prefix: 'x-', tokens: { 'bg-body': 'light-dark(var(--red-100), var(--gray-975))' }
  })

  // Each mode renders its own half.
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const light = await background()
  await page.evaluate(() => window.playgroundPrefs.save({ colorMode: 'dark' }))
  const dark = await background()
  expect(light).not.toBe(dark)
  expect(dark).toBe(await page.evaluate(() => {
    const probe = document.createElement('div')
    probe.style.backgroundColor = 'var(--x-gray-975)'
    document.body.append(probe)
    return getComputedStyle(probe).backgroundColor
  }))
})

test('an edit wins over the primary hue and stays when the hue changes', async ({ page }) => {
  await load(page, 'config=default&primary=teal')
  await openEditor(page, 'primary-bg')
  await field(page, 'primary-bg').fill('rgb(255, 0, 0)')
  expect(await inline(page, '--bs-primary-bg')).toBe('rgb(255, 0, 0)')
  await page.evaluate(() => window.playgroundPrefs.save({ primary: 'pink' }))
  expect(await inline(page, '--bs-primary-bg')).toBe('rgb(255, 0, 0)')
  expect(await inline(page, '--bs-primary-base')).toBe('var(--bs-pink-500)')
})

test('Remint from a hue restates every key of a theme color', async ({ page }) => {
  await load(page, 'config=default')
  await openEditor(page, 'primary')
  await editor(page).locator('[data-remint="primary"] select').selectOption('teal')
  const edits = await page.evaluate(() => window.playgroundPrefs.readEdits('default').tokens)
  // `contrast` stays `var(--white)`, the default, so it isn't an edit.
  expect(Object.keys(edits)).toHaveLength(8)
  expect(edits['primary-bg-subtle']).toBe('light-dark(var(--teal-100), var(--teal-900))')
  expect(await inline(page, '--bs-primary-base')).toBe('var(--bs-teal-500)')
  await expect(editor(page).locator('[data-token="primary-border"]')).toHaveClass(/edited/)
})

test('embedded views keep showing the saved config', async ({ page }) => {
  await load(page, 'config=default')
  await page.evaluate(() => window.playgroundPrefs.saveEdits({ prefix: 'bs-', tokens: { 'radius-5': '0' } }, 'default'))
  expect(await radius(page)).toBe('0px')
  await page.goto(`${URL}?freeze&config=default&embed`)
  await page.waitForFunction(() => window.bootstrap && !document.getElementById('playground-config-pending'))
  expect(await radius(page)).not.toBe('0px')
})

test('Escape clears the filter, then closes the editor', async ({ page }) => {
  await load(page, 'config=default')
  await openEditor(page, 'radius')
  await page.keyboard.press('Escape')
  await expect(editor(page)).toHaveAttribute('open', '')
  await expect(editor(page).locator('.filter')).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(editor(page)).not.toHaveAttribute('open', '')
})

test('the token inspector opens a root token in the editor', async ({ page }) => {
  await load(page, 'config=default')
  await page.keyboard.press('Alt+Shift+KeyI')
  await page.locator('.btn-solid.theme-primary').first().click()
  const inspector = page.locator('#playground-token-inspector .panel')
  const padding = inspector.locator('[data-property="padding"] > ol > [data-token="--bs-btn-padding-x"]')
  // A component token is #342's: no Edit. The root token it reads has one.
  await expect(padding.locator('> .step-head .edit')).toHaveCount(0)
  await padding.locator('> ol > [data-token="--bs-btn-input-padding-x"] > .step-head .edit').click()

  // The inspector leaves, the editor opens on the token, its field focused.
  await expect(page.locator('#playground-token-inspector')).toHaveCount(0)
  await expect(editor(page)).toHaveAttribute('open', '')
  await expect(editor(page).locator('.filter')).toHaveValue('btn-input-padding-x')
  await expect(editor(page).locator('[data-token="btn-input-padding-x"] [data-part]').first()).toBeFocused()
})
