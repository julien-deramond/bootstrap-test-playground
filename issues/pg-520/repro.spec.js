// Fixed when the badge, the solid button and the dark card read in print: each
// has `print-color-adjust: exact`, which keeps its background, or a text color
// with at least 4.5:1 contrast on the white page a print without backgrounds
// leaves. Print emulation keeps backgrounds in a screenshot, but the computed
// property still says what a real print does, so no PDF is needed.
import { test } from '../../tests/issues/fixtures.js'

// Scoped to the markup under test: the page's own header has badges too.
const scope = '[data-playground-repro]'
const targets = [
  { name: 'badge', box: `${scope} .badge`, text: `${scope} .badge` },
  { name: 'solid button', box: `${scope} .btn-solid`, text: `${scope} .btn-solid` },
  { name: 'dark card', box: `${scope} .card[data-bs-theme="dark"]`, text: `${scope} .card[data-bs-theme="dark"] .card-text` }
]

test('badge, solid button and dark card read in print', async ({ page, repro }) => {
  await repro.open()
  await page.emulateMedia({ media: 'print' })

  const results = []

  for (const { name, box, text } of targets) {
    const measured = await page.evaluate(({ box: boxSelector, text: textSelector }) => {
      const channels = color => {
        // Any CSS color (oklch, color-mix, light-dark) goes through a canvas to get sRGB.
        const context = document.createElement('canvas').getContext('2d')
        context.fillStyle = '#fff'
        context.fillRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
      }

      const luminance = rgb => {
        const [r, g, b] = rgb.map(value => {
          const channel = value / 255
          return channel <= 0.039_28 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
        })
        return (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
      }

      const { color } = getComputedStyle(document.querySelector(textSelector))
      const ratio = 1.05 / (luminance(channels(color)) + 0.05)
      return {
        adjust: getComputedStyle(document.querySelector(boxSelector)).printColorAdjust,
        color,
        ratio
      }
    }, { box, text })

    results.push({ name, ...measured, fixed: measured.adjust === 'exact' || measured.ratio >= 4.5 })
  }

  const failing = results.filter(result => !result.fixed)
  const details = failing.length === 0 ?
    'badge, solid button and dark card keep their background or have a dark enough text in print' :
    failing.map(result => `${result.name}: print-color-adjust ${result.adjust}, text ${result.color} is ${result.ratio.toFixed(2)}:1 on white`).join('; ')

  repro.verdict(failing.length === 0, details)
})
