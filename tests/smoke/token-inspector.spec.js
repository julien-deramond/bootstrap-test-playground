// The toolbar's token inspector (src/js/token-inspector.js): click an element
// to see the tokens that style it. On the kitchen sink's buttons, it checks
// the chain of `--bs-btn-padding-x` end to end with each link's selector and
// layer, the size's rebinding winning on source order, the used color next to
// a color chain, the link to the token reference, the state groups, the
// theme in effect, the keyboard path (Enter on the focused element, Escape),
// and that it follows a config switch to another prefix and `?css=dist`
// without a reload.
//
// A failure here is the playground's to fix, never an entry in known-issues.js.
import { expect, test } from '@playwright/test'

const URL = '/kitchen-sink/components-button.html'

async function load(page, query = '') {
  await page.goto(`${URL}?freeze${query}`)
  await page.waitForFunction(() => document.getElementById('playground-toolbar') && !document.getElementById('playground-config-pending'))
}

const panel = page => page.locator('#playground-token-inspector .panel')
// The first link of a token chain read by `property`, and the one after it.
const step = (page, property, token) => panel(page).locator(`[data-property="${property}"] > ol > [data-token="${token}"]`)
const next = (link, token) => link.locator(`> ol > [data-token="${token}"]`)

test.describe('token inspector', () => {
  test.use({ reducedMotion: 'reduce' })

  test('shows the chain of each token with its selector, layer and value', async ({ page }) => {
    await load(page)
    const toolbar = page.locator('#playground-toolbar')
    await toolbar.getByRole('button', { name: /^Playground settings/ }).click()
    await toolbar.getByRole('button', { name: /^Inspect tokens/ }).click()
    // The panel closes, its button follows the state.
    const toggle = toolbar.locator('.token-inspector')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')

    // The toolbar's panel closed, so the click lands on the page, and the
    // button doesn't get it.
    await page.locator('.btn-solid.theme-primary').first().click()
    await expect(panel(page)).toHaveAttribute('data-element', 'button.btn-solid.theme-primary')
    await expect(panel(page).locator('[data-theme]')).toHaveAttribute('data-theme', 'theme-primary')

    const padding = step(page, 'padding', '--bs-btn-padding-x')
    await expect(padding).toHaveAttribute('data-selector', '.btn-solid')
    await expect(padding).toHaveAttribute('data-layer', 'components')
    const root = next(padding, '--bs-btn-input-padding-x')
    await expect(root).toHaveAttribute('data-selector', ':root')
    await expect(root).toHaveAttribute('data-layer', '')
    await expect(root).toHaveAttribute('data-value', /^0?\.75rem$/)
    await expect(padding.locator('> .step-head .copy')).toHaveAttribute('data-copy', /^\.btn-solid \{\n {2}--bs-btn-padding-x: 0?\.75rem;\n\}$/)
    // Each token links to its row on the token reference, without the prefix.
    await expect(padding.locator('> .step-head a.reference')).toHaveAttribute('href', /\/pages\/tokens\.html#btn-padding-x$/)

    // A color: the chain down to the palette, and the used color.
    const background = panel(page).locator('[data-property="background-color"]')
    await expect(background.locator('.swatch')).toHaveCount(1)
    await expect(next(step(page, 'background-color', '--bs-btn-bg'), '--bs-theme-bg')).toHaveAttribute('data-selector', '.theme-primary')

    // States in their own groups.
    await expect(panel(page).locator('details[data-state="hover"]')).toHaveCount(1)
    await expect(panel(page).locator('details[data-state="active"]')).toHaveCount(1)

    // No link disagrees with what the browser computes.
    await expect(panel(page).locator('[data-mismatch]')).toHaveCount(0)

    // A size rebinds the token in a rule of the same layer and specificity:
    // source order makes it win.
    await page.locator('.btn-solid.theme-primary.btn-sm').first().click()
    const small = step(page, 'padding', '--bs-btn-padding-x')
    await expect(small).toHaveAttribute('data-selector', '.btn-sm')
    await expect(next(small, '--bs-btn-input-sm-padding-x')).toHaveAttribute('data-selector', ':root')

    // With the settings panel open, Escape closes it and leaves the mode on.
    await page.keyboard.press('Alt+Shift+KeyP')
    await expect(toolbar.locator('dialog')).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')
    await expect(toolbar.locator('dialog')).not.toHaveAttribute('open', '')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')

    await page.keyboard.press('Escape')
    await expect(page.locator('#playground-token-inspector')).toHaveCount(0)
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  })

  test('works from the keyboard', async ({ page }) => {
    await load(page)
    const button = page.locator('.btn-outline.theme-primary').first()
    await button.focus()
    await page.keyboard.press('Alt+Shift+KeyI')
    await page.keyboard.press('Enter')
    await expect(panel(page)).toHaveAttribute('data-element', 'button.btn-outline.theme-primary')
    await expect(panel(page).getByRole('heading', { level: 2 })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(page.locator('#playground-token-inspector')).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test('follows a config with another prefix and dist without a reload', async ({ page }) => {
    await load(page)
    await page.keyboard.press('Alt+Shift+KeyI')
    await page.locator('.btn-solid.theme-primary').first().click()
    await expect(step(page, 'padding', '--bs-btn-padding-x')).toHaveCount(1)

    await page.evaluate(() => window.playgroundPrefs.save({ config: 'prefix-x' }))
    await expect(step(page, 'padding', '--x-btn-padding-x')).toHaveAttribute('data-selector', '.btn-solid')
    await expect(next(step(page, 'padding', '--x-btn-padding-x'), '--x-btn-input-padding-x')).toHaveAttribute('data-selector', ':root')
    await expect(step(page, 'padding', '--x-btn-padding-x').locator('> .step-head a.reference')).toHaveAttribute('href', /#btn-padding-x$/)

    await page.evaluate(() => window.playgroundPrefs.save({ config: 'working', css: 'dist' }))
    await expect(next(step(page, 'padding', '--bs-btn-padding-x'), '--bs-btn-input-padding-x')).toHaveAttribute('data-value', /^0?\.75rem$/)
  })
})
