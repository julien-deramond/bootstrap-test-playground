// Composed configs, `?config=base+layer…` (src/js/config-composition.js): the
// base brings its main.scss and tokens.css, each layer only its tokens.css,
// in order. `square` sets `$radius: 0` in Sass, so it can only be the base;
// `dark-first` and `serif` are tokens-only, so they can be layers. Checked on
// the page, then in the toolbar, the home page's Configs view, the compare
// view and the matrix, which all read a value with the same parser.
import { expect, test } from '@playwright/test'

const URL = '/kitchen-sink/components-button.html'
const toolbar = page => page.locator('#playground-toolbar')

// What the page applies: `square`'s radius, `dark-first`'s color scheme,
// `serif`'s body font, and the layers' links, in order.
const applied = page => page.evaluate(() => {
  const style = getComputedStyle(document.documentElement)
  return {
    radius: style.getPropertyValue('--bs-radius-5').trim(),
    scheme: style.colorScheme,
    serif: getComputedStyle(document.body).fontFamily.includes('ui-serif'),
    layers: [...document.querySelectorAll('link[data-playground-layer]')].map(link => link.dataset.playgroundLayer)
  }
})

async function load(page, params, warnings = []) {
  page.on('console', message => {
    if (message.type() === 'warning') {
      warnings.push(message.text())
    }
  })
  await page.goto(`${URL}?freeze&${params}`)
  await page.waitForFunction(() => window.bootstrap && !document.getElementById('playground-config-pending'))
  return warnings
}

test('+, %2B and a space all compose the base and its layer', async ({ page }) => {
  for (const params of ['config=square+dark-first', 'config=square%2Bdark-first', 'config=square%20dark-first']) {
    const warnings = await load(page, params)
    expect(await applied(page), params).toMatchObject({ radius: '0', scheme: 'dark', layers: ['dark-first'] })
    expect(warnings, params).toEqual([])
  }
})

test('token edits belong to the composition, however its URL spells it, and the editor names it', async ({ page }) => {
  await load(page, 'config=square+dark-first')
  await page.keyboard.press('Alt+Shift+KeyE')
  const editor = page.locator('#playground-token-editor dialog')
  await expect(editor).toHaveAttribute('open', '')
  await expect(editor.locator('p.context')).toContainText('the square + dark-first composition')
  await editor.locator('.filter').fill('radius-5')
  await editor.locator('[data-token="radius-5"] [data-part="raw"]').fill('2rem')
  await expect(toolbar(page).locator('.summary')).toHaveAccessibleName(/square \+ dark-first · 1 edit$/)
  await expect(editor.locator('.export-code')).toContainText('on top of the square + dark-first composition')

  await load(page, 'config=square%20dark-first')
  expect(await page.evaluate(() => window.playgroundPrefs.readEdits('square+dark-first').tokens)).toEqual({ 'radius-5': '2rem' })
  expect((await applied(page)).radius).toBe('2rem')
  // The base alone is another config, with no edits.
  await load(page, 'config=square')
  expect((await applied(page)).radius).toBe('0')
})

test('a part that can\'t apply is left out with a warning, the rest still applies', async ({ page }) => {
  let warnings = await load(page, 'config=dark-first+square')
  expect(await applied(page)).toMatchObject({ scheme: 'dark', layers: [] })
  expect((await applied(page)).radius).not.toBe('0')
  expect(warnings).toEqual([expect.stringMatching(/left out `square`: it is not tokens-only/)])

  warnings = []
  await load(page, 'config=prefix-x+dark-first', warnings)
  expect((await applied(page)).layers).toEqual([])
  expect(warnings).toEqual([expect.stringMatching(/left out `dark-first`: `prefix-x` changes the custom property prefix/)])

  warnings = []
  await load(page, 'config=square+nope+dark-first', warnings)
  expect(await applied(page)).toMatchObject({ radius: '0', layers: ['dark-first'] })
  expect(warnings).toEqual([expect.stringMatching(/left out `nope`: no config has this name/)])
})

test('with the CSS from dist, every layer still applies', async ({ page }) => {
  await load(page, 'css=dist&config=serif+dark-first')
  expect(await applied(page)).toMatchObject({ scheme: 'dark', serif: true, layers: ['dark-first'] })
  await page.keyboard.press('Alt+Shift+P')
  const panel = toolbar(page).getByRole('dialog', { name: 'Playground settings' })
  await expect(panel.locator('[data-note="dist"]')).toBeHidden()
})

test('the toolbar picks a base and adds or removes layers', async ({ page }) => {
  await load(page, '')
  const summary = toolbar(page).getByRole('button', { name: /^Playground settings/ })
  await summary.click()
  const panel = toolbar(page).getByRole('dialog', { name: 'Playground settings' })

  // The radios are visually hidden: click the label, as a user would.
  await panel.locator('.config[data-config="square"] > label').click()
  await panel.getByRole('checkbox', { name: 'Layer dark-first on top' }).check()
  await expect(summary).toHaveAccessibleName(/^Playground settings: square \+ dark-first/)
  await expect.poll(() => applied(page)).toMatchObject({ radius: '0', scheme: 'dark', layers: ['dark-first'] })
  expect(await page.evaluate(() => window.playgroundPrefs.read().config)).toBe('square+dark-first')

  // The base can't be its own layer, and a new base keeps the layers.
  await panel.locator('.config[data-config="serif"] > label').click()
  await expect(panel.getByRole('checkbox', { name: 'Layer serif on top' })).toBeDisabled()
  await expect(summary).toHaveAccessibleName(/^Playground settings: serif \+ dark-first/)

  // A layer's own color modes join the theme list.
  await panel.getByRole('checkbox', { name: 'Layer color-modes-custom on top' }).check()
  await expect(panel.getByRole('radio', { name: /^sepia$/i })).toHaveCount(1)
  expect((await applied(page)).layers).toEqual(['dark-first', 'color-modes-custom'])

  await panel.getByRole('checkbox', { name: 'Layer dark-first on top' }).uncheck()
  await expect.poll(async () => (await applied(page)).layers).toEqual(['color-modes-custom'])

  // A base with another prefix takes no layer.
  await panel.locator('.config[data-config="prefix-x"] > label').click()
  await expect(summary).toHaveAccessibleName(/^Playground settings: prefix-x/)
  await expect(panel.getByRole('checkbox', { name: 'Layer dark-first on top' })).toBeDisabled()
  await expect.poll(async () => (await applied(page)).layers).toEqual([])
})

test('the home page marks the base as applied and the layers as layered', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => window.playgroundPrefs.save({ config: 'square+dark-first' }))
  await page.goto('/#configs')
  await expect(page.getByRole('button', { name: 'Applied square' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Layer dark-first on top' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Layer serif on top' }).click()
  await expect(page.getByRole('button', { name: 'Layer serif on top' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => window.playgroundPrefs.read().config)).toBe('square+dark-first+serif')
})

test('a compare pane round-trips a composition through its URL', async ({ page }) => {
  await page.goto('/compare.html?page=%2Fkitchen-sink%2Fcomponents-button.html&a=config%3Dsquare%2Bdark-first&b=config%3Dsquare')
  const panes = page.locator('#compare-panes > .compare-pane')
  await expect(panes.first().locator('select[data-field="config"]')).toHaveValue('square')
  await expect(panes.first().getByRole('combobox', { name: 'Layers' })).toHaveValue('dark-first')
  await expect(panes.first().locator('iframe')).toHaveAttribute('src', /config=square%2Bdark-first/)

  await panes.nth(1).getByRole('combobox', { name: 'Layers' }).fill('serif dark-first')
  await panes.nth(1).getByRole('combobox', { name: 'Layers' }).press('Enter')
  await expect(panes.nth(1).locator('iframe')).toHaveAttribute('src', /config=square%2Bserif%2Bdark-first/)
  expect(new globalThis.URL(page.url()).searchParams.get('b')).toBe('config=square%2Bserif%2Bdark-first')
})

test('the matrix takes a composed column next to its parts', async ({ page }) => {
  await page.goto('/matrix.html?page=%2Fkitchen-sink%2Fcomponents-button.html&configs=default,square,square+dark-first,dark-first+square&themes=light')
  await expect(page.locator('.matrix-head:not(.matrix-corner)')).toHaveText(['default', 'square', 'square+dark-first'])
  await expect(page.locator('.matrix-cell iframe').nth(2)).toHaveAttribute('src', /config=square%2Bdark-first/)
})
