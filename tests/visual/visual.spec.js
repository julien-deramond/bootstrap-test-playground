// Screenshots every page of the playground and compares them with the
// baselines in screenshots/<platform>/. Kitchen sink pages get one screenshot
// per example, other pages one full-page screenshot.
//
// Pages load with `?chrome=0&freeze`, so only Bootstrap markup shows and it
// renders the same way every time. The matrix comes from the environment:
// VISUAL_THEMES, VISUAL_DIRS and VISUAL_CONFIGS, and VISUAL_SCOPE limits the
// pages (see shared.js).
import { expect, test } from '@playwright/test'
import { collectPages } from '../../scripts/lib/pages.mjs'
import {
  VARIANTS, baseline, inScope, openPage, snapshotPath
} from './shared.js'

// Pages left out: tests/smoke/tokens.spec.js covers the token reference,
// whose full-page screenshot would be thousands of pixels tall and change
// with every token Bootstrap touches.
const SKIPPED = new Set(['/pages/tokens.html'])

const pages = collectPages('/').flatMap(({ dir, pages }) => pages.map(page => ({ ...page, group: dir }))).filter(({ url }) => inScope(url) && !SKIPPED.has(url))

for (const variant of VARIANTS) {
  test.describe(variant.name, () => {
    test.use({ colorScheme: variant.theme === 'dark' ? 'dark' : 'light' })

    for (const { url, group, sections } of pages) {
      test(url, async ({ page }) => {
        await openPage(page, url, variant)
        const name = [variant.name, ...snapshotPath(url)]

        if (group === 'kitchen-sink') {
          for (const { id } of sections) {
            const section = page.locator(`.bd-kitchen-sink-section[aria-labelledby="${id}"]`)
            await expect.soft(section, `example #${id}`).toHaveScreenshot(baseline([...name, `${id}.png`]))
          }
        } else {
          // An indeterminate <progress> animates in the browser's own shadow
          // DOM, out of reach of Playwright's `animations: 'disabled'`, so no
          // two screenshots match. Its track keeps its space and goes blank.
          await page.addStyleTag({ content: 'progress:indeterminate { visibility: hidden; }' })
          // A long page (the forms matrix) takes WebKit more than the default
          // 5 s to capture on a CI runner.
          await expect.soft(page).toHaveScreenshot(baseline([...name, 'page.png']), { fullPage: true, timeout: 20_000 })
        }
      })
    }
  })
}
