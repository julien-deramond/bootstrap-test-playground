// Captures the forms matrix and the real screens with the root font size
// raised, the way a user who set a larger default text size sees them: WCAG
// 1.4.4 asks for 200%. Every `rem` follows `html { font-size }`, so a `px`
// height, a clipped floating label or a fixed-width box shows at once.
// Baselines are <variant>/<page>/text-<size>.png, next to the 100% ones of
// visual.spec.js, with the same VISUAL_THEMES, VISUAL_DIRS, VISUAL_CONFIGS
// and VISUAL_SCOPE. VISUAL_FONT_SIZES picks the sizes (default `200`; the
// presets of the toolbar's Text size are 125, 150, 200 and 62.5).
import { expect, test } from '@playwright/test'
import { collectPages } from '../../scripts/lib/pages.mjs'
import {
  VARIANTS, baseline, inScope, openPage, snapshotPath
} from './shared.js'

const SIZES = (process.env.VISUAL_FONT_SIZES || '200').split(',').map(size => size.trim()).filter(Boolean)
const pages = collectPages('/')
  .flatMap(({ pages }) => pages)
  .map(({ url }) => url)
  .filter(url => (url === '/pages/forms-matrix.html' || url.startsWith('/screens/')) && inScope(url))

for (const size of SIZES) {
  for (const variant of VARIANTS) {
    test.describe(`${variant.name} at ${size}% text`, () => {
      test.use({ colorScheme: variant.theme === 'dark' ? 'dark' : 'light' })

      for (const url of pages) {
        test(url, async ({ page }) => {
          await openPage(page, url, variant, { fs: size })
          expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(`${16 * Number(size) / 100}px`)
          // An indeterminate <progress> animates out of Playwright's reach, as in visual.spec.js.
          await page.addStyleTag({ content: 'progress:indeterminate { visibility: hidden; }' })
          await expect.soft(page).toHaveScreenshot(baseline([variant.name, ...snapshotPath(url), `text-${size}.png`]), { fullPage: true, timeout: 20_000 })
        })
      }
    })
  }
}
