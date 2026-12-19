// pages/theme-matrix.html: its columns follow the theme colors of the config's
// compiled CSS, every row has its partial's status and a measured verdict,
// `.theme-reset` looks like no theme on every row, and the nesting cases pass.
// It isn't a smoke scenario (those are per kitchen sink component) but runs
// with the suite.
import { expect, test } from '@playwright/test'

const URL = '/pages/theme-matrix.html'

// `chrome=0` hides the page's own controls, so the body control's test keeps them.
async function open(page, config, chrome = '0') {
  await page.route(target => target.hostname !== 'localhost', route => route.abort())
  await page.goto(`${URL}?config=${config}&chrome=${chrome}&freeze`)
  await page.waitForFunction(() => !('playgroundBusy' in document.documentElement.dataset), null, { timeout: 30_000 })
  return page.evaluate(() => window.playgroundThemeMatrix)
}

test.describe('theme matrix', () => {
  test('reads the default config\'s eight theme colors', async ({ page }) => {
    const { themes, prefix } = await open(page, 'default')
    expect(themes.toSorted()).toEqual(['accent', 'danger', 'info', 'inverse', 'primary', 'secondary', 'success', 'warning'])
    expect(prefix).toBe('bs-')
    // No theme, every color, then the reset column.
    await expect(page.locator('#theme-matrix tbody tr').first().locator('td')).toHaveCount(2 + 1 + themes.length + 1)
  })

  test('follows a config that adds and removes theme colors', async ({ page }) => {
    const { themes } = await open(page, 'brand')
    expect(themes).toEqual(expect.arrayContaining(['brand', 'tertiary']))
    expect(themes).not.toContain('info')
    expect(themes).not.toContain('secondary')
  })

  test('follows a config that changes the prefix', async ({ page }) => {
    const { themes, prefix } = await open(page, 'prefix-x')
    expect(prefix).toBe('x-')
    expect(themes).toHaveLength(8)
  })

  test('gives every row its partial\'s status and a verdict, and reset matches no theme', async ({ page }) => {
    const { rows, themes } = await open(page, 'default')
    expect(rows.length).toBeGreaterThan(40)
    for (const row of rows) {
      expect.soft(row.themed, `${row.name}: partial ${row.partial} found`).not.toBeNull()
      expect.soft(row.total, `${row.name}: one cell per theme`).toBe(themes.length)
      expect.soft(row.resetMatchesNone, `${row.name}: .theme-reset cell matches the no-theme cell`).toBe(true)
    }

    const byName = Object.fromEntries(rows.map(row => [row.name, row]))
    expect(byName.alert).toMatchObject({ themed: true, reacts: true })
    expect(byName['form-control']).toMatchObject({ themed: false, reacts: false })
  })

  test('shows the reason or tracking issue of every partial that reads no theme token', async ({ page }) => {
    const { rows } = await open(page, 'default')
    const plain = rows.filter(row => row.themed === false)
    expect(plain.length).toBeGreaterThan(0)
    for (const row of plain) {
      expect.soft(row.known, `${row.name}: ${row.partial} is in scripts/known-themes.mjs`).toBe(true)
      await expect.soft(page.locator(`#theme-matrix tr[data-row="${row.name}"] [data-pg-known]`)).not.toHaveText('not in known-themes')
    }
  })

  test('passes every nesting case', async ({ page }) => {
    const { nesting } = await open(page, 'default')
    expect(nesting.map(({ name }) => name)).toEqual(['ancestor', 'override', 'reset', 'contrast', 'body'])
    expect(nesting.filter(({ pass }) => !pass)).toEqual([])
  })

  test('the body control themes the page and keeps the nesting cases', async ({ page }) => {
    await open(page, 'default', '1')
    await page.locator('#theme-matrix-body').selectOption('success')
    await expect(page.locator('body')).toHaveClass(/\btheme-success\b/)
    const { nesting } = await page.evaluate(() => window.playgroundThemeMatrix)
    expect(nesting.find(({ name }) => name === 'body').pass).toBe(true)
    expect(nesting.find(({ name }) => name === 'reset').pass).toBeNull()
  })
})
