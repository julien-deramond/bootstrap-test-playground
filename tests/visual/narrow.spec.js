// Captures the pages that show how a layout holds at the narrowest width WCAG
// 1.4.10 (reflow) asks for: pages/stress-text.html and pages/stress-narrow.html
// at 320px, full page. Baselines are <variant>/pages/<name>/narrow.png, next to
// the 1280px ones of visual.spec.js, with the same VISUAL_THEMES, VISUAL_DIRS,
// VISUAL_CONFIGS and VISUAL_SCOPE.
import { expect, test } from '@playwright/test'
import { VARIANTS, baseline, inScope, openPage, snapshotPath } from './shared.js'

const WIDTH = 320
const PAGES = ['/pages/stress-text.html', '/pages/stress-narrow.html']

for (const url of PAGES.filter(inScope)) {
  for (const variant of VARIANTS) {
    test.describe(variant.name, () => {
      test.use({
        colorScheme: variant.theme === 'dark' ? 'dark' : 'light',
        viewport: { width: WIDTH, height: 800 }
      })

      test(`${url} at ${WIDTH}px`, async ({ page }) => {
        await openPage(page, url, variant)
        // An indeterminate <progress> animates out of Playwright's reach, as in visual.spec.js.
        await page.addStyleTag({ content: 'progress:indeterminate { visibility: hidden; }' })
        await expect(page).toHaveScreenshot(baseline([variant.name, ...snapshotPath(url), 'narrow.png']), { fullPage: true, timeout: 20_000 })
      })
    })
  }
}
