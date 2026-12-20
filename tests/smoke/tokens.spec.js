// pages/tokens.html: every token of the loaded config with its declarations,
// layer, flags and live values, following the config without a reload. It
// isn't a smoke scenario (those are per kitchen sink component) but runs with
// the suite. The visual suite leaves this page out.
import { expect, test } from '@playwright/test'

const URL = '/pages/tokens.html'

async function open(page, query) {
  await page.route(target => target.hostname !== 'localhost', route => route.abort())
  await page.goto(`${URL}?${query}`)
  await page.waitForFunction(() => !('playgroundBusy' in document.documentElement.dataset), null, { timeout: 30_000 })
  return page.evaluate(() => window.playgroundTokens)
}

test.describe('token reference', () => {
  test('lists the default config\'s tokens with their declarations and flags', async ({ page }) => {
    const { tokens, prefix, modes } = await open(page, 'config=default')
    expect(prefix).toBe('bs-')
    expect(modes).toEqual(['light', 'dark'])
    expect(Object.keys(tokens).length).toBeGreaterThan(1000)

    const padding = tokens['--btn-padding-x']
    expect(padding.scope).toBe('component')
    expect(padding.family).toBe('btn')
    expect(padding.declarations).toContainEqual(expect.objectContaining({ selector: expect.stringMatching(/^\.btn,/), layer: 'components' }))
    expect(padding.probe).toBe('component')
    expect(padding.values.light.value).toMatch(/rem$/)
    expect(padding.example).toMatch(/^\/kitchen-sink\/components-button\.html/)

    // Read without a fallback, never defined: flagged with its tracking issue.
    expect(tokens['--nav-link-font-weight']).toMatchObject({ status: 'undefined', flags: [{ kind: 'undefined', issue: 521, known: true }] })
    // Defined, never read, and known with a reason.
    expect(tokens['--radius-1']).toMatchObject({ scope: 'global', status: 'unread', flags: [{ kind: 'unread', known: true }] })

    // A read the CSSOM loses: `border-color: var(…)` then `border-bottom-color`.
    expect(tokens['--nav-tabs-link-active-border-color'].status).toBe('read')

    // Same flags as `npm run audit-tokens`, which has no new finding for default.
    const unknown = Object.entries(tokens).filter(([, token]) => token.flags.some(flag => !flag.known)).map(([name]) => name)
    expect(unknown).toEqual([])
  })

  test('resolves color tokens per color mode', async ({ page }) => {
    const { tokens } = await open(page, 'config=default')
    const { light, dark } = tokens['--bg-body'].values
    expect(light.color).toBeTruthy()
    expect(dark.color).toBeTruthy()
    expect(light.color).not.toBe(dark.color)
  })

  test('follows a config switched from the toolbar without a reload', async ({ page }) => {
    const before = await open(page, 'config=default')
    const radius = before.tokens['--radius-1'].values.light.value
    await page.evaluate(() => {
      window.pgNotReloaded = true
      window.playgroundPrefs.save({ config: 'pill' })
    })
    await page.waitForFunction(() => window.playgroundTokens.config === 'pill', null, { timeout: 30_000 })
    const after = await page.evaluate(() => window.playgroundTokens)
    expect(await page.evaluate(() => window.pgNotReloaded)).toBe(true)
    expect(after.tokens['--radius-1'].values.light.value).not.toBe(radius)
  })

  test('names tokens without the prefix of the config', async ({ page }) => {
    const defaults = await open(page, 'config=default')
    const prefixed = await open(page, 'config=prefix-x')
    expect(prefixed.prefix).toBe('x-')
    // Sass writes a few tokens with `--bs-` whatever the prefix, for the
    // JavaScript (scripts/known-tokens.mjs): those are the only names that move.
    const names = tokens => Object.keys(tokens).filter(name => !name.startsWith('--bs-')).toSorted()
    expect(prefixed.absent.every(name => `--bs-${name.slice(2)}` in prefixed.tokens)).toBe(true)
    expect(names(prefixed.tokens)).toEqual(names(defaults.tokens).filter(name => !prefixed.absent.includes(name)))
  })

  test('keeps filters in the URL and opens the row of the hash', async ({ page }) => {
    await open(page, 'config=default&status=undefined#nav-link-font-weight')
    await expect(page.locator('#tokens-status')).toHaveValue('undefined')
    await expect(page.locator('tr#nav-link-font-weight')).toBeVisible()
    await expect(page.locator('tr#nav-link-font-weight [data-flag="undefined"] a')).toHaveAttribute('href', /\/issues\/521$/)

    await page.locator('#tokens-scope').selectOption('component')
    await expect(page).toHaveURL(/[?&]scope=component/)
    await expect(page).toHaveURL(/[?&]status=undefined/)
  })
})
