// The token editor (src/js/token-editor.js): root token edits applied live by
// public/playground-prefs.js, per config, with the config's prefix, before the
// primary hue, kept across reloads until reset, counted in the pill, the
// two exports, and the token inspector's Edit hand-off, then the Component
// tab. The suites run on a build, so "Save as config", which needs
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
  await padding.locator('> ol > [data-token="--bs-btn-input-padding-x"] > .step-head .edit').click()

  // The inspector leaves, the editor opens on the token, its field focused.
  await expect(page.locator('#playground-token-inspector')).toHaveCount(0)
  await expect(editor(page)).toHaveAttribute('open', '')
  await expect(editor(page).getByRole('tab', { name: 'Root' })).toHaveAttribute('aria-selected', 'true')
  await expect(editor(page).locator('.filter')).toHaveValue('btn-input-padding-x')
  await expect(editor(page).locator('[data-token="btn-input-padding-x"] [data-part]').first()).toBeFocused()
})

// The Component tab (#342): component tokens edited on the rule that declares
// them, in `@layer custom`.
const BUTTON_LIST = '.btn, .btn-link, .btn-icon, .btn-solid, .btn-outline, .btn-subtle, .btn-text'
const componentField = (page, token, part = 'raw') => editor(page).locator(`[data-component-token="${token}"] [data-part="${part}"]`)
const paddingOf = (page, selector) => page.locator(selector).first().evaluate(element => getComputedStyle(element).paddingInlineStart)

async function openRule(page, selector) {
  await page.keyboard.press('Alt+Shift+KeyE')
  await expect(editor(page)).toHaveAttribute('open', '')
  await editor(page).getByRole('tab', { name: /^Component/ }).click()
  await editor(page).getByRole('combobox', { name: 'Rule' }).fill(selector)
  await editor(page).getByRole('button', { name: 'Open', exact: true }).click()
  await expect(editor(page).locator('.target code')).toHaveText(selector)
}

test('Edit on a component token opens its whole rule, and the edit moves the button live', async ({ page }) => {
  await load(page, 'config=default')
  const small = await paddingOf(page, '.btn-sm')
  await page.keyboard.press('Alt+Shift+KeyI')
  await page.locator('.btn-solid.theme-primary').first().click()
  const padding = page.locator('#playground-token-inspector .panel [data-property="padding"] > ol > [data-token="--bs-btn-padding-x"]')
  await padding.locator('> .step-head .edit').click()

  await expect(page.locator('#playground-token-inspector')).toHaveCount(0)
  await expect(editor(page).getByRole('tab', { name: /^Component/ })).toHaveAttribute('aria-selected', 'true')
  await expect(editor(page).locator('.target code')).toHaveText(BUTTON_LIST)
  // The part that matched the button is a narrower target.
  await expect(editor(page).getByRole('radio', { name: /^The whole rule/ })).toBeChecked()
  await expect(editor(page).getByRole('radio', { name: 'Only .btn-solid' })).not.toBeChecked()
  await expect(componentField(page, 'btn-padding-x')).toBeFocused()
  // The size rules set it too, and the edit wins over them.
  const also = editor(page).locator('[data-component-token="btn-padding-x"] .also')
  await expect(also.locator('summary')).toHaveText(/this edit wins over them/)
  await expect(also).toContainText('.btn-sm')

  await componentField(page, 'btn-padding-x').fill('3rem')
  expect(await paddingOf(page, '.btn-solid.theme-primary')).toBe('48px')
  expect(await paddingOf(page, '.btn-sm')).toBe('48px')
  expect(small).not.toBe('48px')
  await expect(page.locator('#playground-toolbar .summary')).toHaveAccessibleName(/default · 1 edit$/)

  // Both exports, unprefixed; Sass through the map that writes the rule.
  const code = editor(page).locator('.export-code')
  await expect(code).toContainText('@layer custom {\n  /* Also wins over')
  await expect(code).toContainText(`  ${BUTTON_LIST} {\n    --btn-padding-x: 3rem;\n  }\n}`)
  await expect(code).not.toContainText(':root {')
  await editor(page).locator('label', { has: page.getByRole('radio', { name: /^Sass/ }) }).click()
  await expect(code).toContainText('$button-tokens: (\n    --btn-padding-x: 3rem,\n  ),')
  await expect(code).toContainText('`$button-tokens` sets `--btn-padding-x`')

  // Only the matched part: other buttons keep their padding.
  await componentField(page, 'btn-padding-x').fill('')
  await editor(page).getByRole('radio', { name: 'Only .btn-solid' }).check()
  await componentField(page, 'btn-padding-x').fill('2rem')
  expect(await paddingOf(page, '.btn-solid.theme-primary')).toBe('32px')
  expect(await paddingOf(page, '.btn-outline')).not.toBe('32px')
  await expect(code).toContainText('Sass has no map for a part of')
})

test('a component edit survives a reload and a config switch, and goes with Reset', async ({ page }) => {
  await load(page, 'config=default')
  await openRule(page, BUTTON_LIST)
  await componentField(page, 'btn-padding-x').fill('3rem')
  expect(await paddingOf(page, '.btn-solid')).toBe('48px')

  // The style declares Bootstrap's layer order first, so `custom` stays after
  // `components` even though it's created before the stylesheets.
  await load(page, 'config=default')
  const style = await page.locator('#playground-token-edits').evaluate(element => element.textContent)
  expect(style).toMatch(/^@layer colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities;\n@layer custom \{/)
  expect(await paddingOf(page, '.btn-solid')).toBe('48px')
  await page.evaluate(() => window.playgroundPrefs.save({ config: 'compact' }))
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.btn-solid')).paddingInlineStart !== '48px')
  await page.evaluate(() => window.playgroundPrefs.save({ config: 'default' }))
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.btn-solid')).paddingInlineStart === '48px')

  await page.locator('#playground-toolbar .summary').click()
  await page.locator('#playground-toolbar dialog').getByRole('button', { name: 'Reset' }).click()
  expect(await paddingOf(page, '.btn-solid')).not.toBe('48px')
  expect(await page.evaluate(() => window.playgroundPrefs.readEdits('default').rules)).toEqual([])
})

test('--btn-color lists the rules that set it again, and the Sass export says they keep their color', async ({ page }) => {
  await load(page, 'config=default')
  await openRule(page, BUTTON_LIST)
  const also = editor(page).locator('[data-component-token="btn-color"] .also')
  await also.locator('summary').click()
  for (const selector of ['.btn-solid', '.btn-outline', '.btn-subtle', '.btn-text']) {
    await expect(also.getByRole('button', { name: selector, exact: true })).toHaveCount(1)
  }

  await expect(also).toContainText('.btn-link')
  await componentField(page, 'btn-color').fill('rgb(255, 0, 0)')
  expect(await page.locator('.btn-outline').first().evaluate(element => getComputedStyle(element).color)).toBe('rgb(255, 0, 0)')
  await editor(page).locator('label', { has: page.getByRole('radio', { name: /^Sass/ }) }).click()
  await expect(editor(page).locator('.export-code')).toContainText(/`\$button-tokens` sets `--btn-color` on `[^`]+` only: `\.btn-solid`.* keep their value/)
})

test('tokens a custom layer can\'t reach are read-only, with the reason', async ({ page }) => {
  await load(page, 'config=default')
  await openRule(page, '.icon-link')
  await expect(editor(page).locator('.component-head .note')).toContainText('@layer helpers')
  await expect(componentField(page, 'icon-link-gap')).toHaveAttribute('readonly', '')

  await editor(page).getByRole('combobox', { name: 'Rule' }).fill('.fade')
  await editor(page).getByRole('button', { name: 'Open', exact: true }).click()
  await expect(editor(page).locator('.component-head .note')).toContainText('outside every cascade layer')
  await expect(editor(page).locator('.component-head .note a')).toHaveText('#149')

  // `.theme-*` tokens alias root tokens: the row links to the Root tab.
  await editor(page).getByRole('combobox', { name: 'Rule' }).fill('.theme-primary')
  await editor(page).getByRole('button', { name: 'Open', exact: true }).click()
  await editor(page).locator('[data-component-token="theme-bg"]').getByRole('button', { name: 'Edit --primary-bg in the Root tab' }).click()
  await expect(editor(page).getByRole('tab', { name: 'Root' })).toHaveAttribute('aria-selected', 'true')
  await expect(editor(page).locator('.filter')).toHaveValue('primary-bg')
})

test('on prefix-x, the live rule uses --x- names and the exports don\'t', async ({ page }) => {
  await load(page, 'config=prefix-x')
  await openRule(page, BUTTON_LIST)
  await componentField(page, 'btn-padding-x').fill('var(--x-spacer-8)')
  const style = await page.locator('#playground-token-edits').evaluate(element => element.textContent)
  expect(style).toContain('--x-btn-padding-x: var(--x-spacer-8);')
  await expect(editor(page).locator('.export-code')).toContainText('--btn-padding-x: var(--spacer-8);')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bootstrap-playground-tokens'))['prefix-x'].rules[0].tokens)).toEqual({ 'btn-padding-x': 'var(--spacer-8)' })
})

test('a hover token is edited on its declaring rule, in its state group', async ({ page }) => {
  await load(page, 'config=default')
  await page.keyboard.press('Alt+Shift+KeyI')
  await page.locator('.btn-solid.theme-primary').first().click()
  const hover = page.locator('#playground-token-inspector .panel details[data-state="hover"]')
  await hover.locator('summary').click()
  await hover.locator('[data-token="--bs-btn-hover-bg"] .edit').first().click()
  await expect(editor(page).locator('.target code')).toHaveText('.btn-solid:hover')
  await expect(editor(page).locator('[data-component-group="hover"] [data-component-token="btn-hover-bg"]')).toHaveCount(1)
  await componentField(page, 'btn-hover-bg').fill('rgb(0, 128, 0)')
  const button = page.locator('.btn-solid.theme-primary').first()
  await button.hover()
  await expect(button).toHaveCSS('background-color', 'rgb(0, 128, 0)')
})
