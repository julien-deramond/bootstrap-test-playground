// Fixed when every state of the reproduction stays visible with forced colors
// on: checked, selected, on, the active nav pill and the progress value. Each
// pair is compared as rendered, since forced colors replace the computed colors
// at paint time and a state can show through a transform, a mask or a native
// appearance: two identical captures mean the state is lost.
import { test } from '../../tests/issues/fixtures.js'

const same = (a, b) => Buffer.compare(a, b) === 0

test('every state of the reproduction stays visible with forced colors', async ({ page, repro }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await repro.open()
  const root = page.locator('[data-playground-repro]').first()
  const shot = locator => locator.screenshot({ animations: 'disabled', caret: 'hide' })
  const results = []

  for (const [name, on, off] of [
    ['checkbox', '#forcedCheckOn', '#forcedCheckOff'],
    ['radio', '#forcedRadioOn', '#forcedRadioOff'],
    ['switch', '#forcedSwitchOn', '#forcedSwitchOff']
  ]) {
    results.push({ name, visible: !same(await shot(root.locator(on)), await shot(root.locator(off))) })
  }

  // The pills have different labels, so compare a strip of their start
  // padding, inside the border, where only the background shows.
  const strip = async locator => {
    const box = await locator.boundingBox()
    const border = await locator.evaluate(element => Number.parseFloat(getComputedStyle(element).borderInlineStartWidth) || 0)
    return page.screenshot({ clip: { x: box.x + border + 2, y: box.y + box.height / 2 - 2, width: 4, height: 4 } })
  }

  const [active, link] = [root.locator('.nav-link.active'), root.locator('.nav-link:not(.active)')]
  results.push({ name: 'active nav pill', visible: !same(await strip(active), await strip(link)) })

  // The progress value: the filled start of the track against its empty end.
  const progress = await root.locator('.progress').boundingBox()
  const area = x => page.screenshot({ clip: { x, y: progress.y + progress.height / 2 - 1, width: 4, height: 2 } })
  results.push({ name: 'progress value', visible: !same(await area(progress.x + progress.width * 0.25), await area(progress.x + progress.width * 0.85)) })

  await repro.screenshot('forced colors')
  const lost = results.filter(result => !result.visible).map(result => result.name)
  repro.verdict(
    lost.length === 0,
    `forced colors on; ${results.map(result => `${result.name}: ${result.visible ? 'visible' : 'lost'}`).join(', ')}`
  )
})
