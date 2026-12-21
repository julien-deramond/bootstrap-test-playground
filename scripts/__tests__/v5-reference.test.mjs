// The comparison helpers of `npm run check-v5`, and the shape of what it compares.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  normalizeText, parseRgb, PROBES, sameColor, sameLength, TOKENS
} from '../lib/v5-reference.mjs'

describe('parseRgb', () => {
  test('reads rgb() and rgba() with commas or spaces', () => {
    assert.deepEqual(parseRgb('rgb(13, 110, 253)'), [13, 110, 253, 1])
    assert.deepEqual(parseRgb('rgba(13, 110, 253, 0.25)'), [13, 110, 253, 0.25])
    assert.deepEqual(parseRgb('rgb(13 110 253 / 25%)'), [13, 110, 253, 0.25])
  })

  test('leaves what isn’t sRGB alone', () => {
    assert.equal(parseRgb('oklch(60% 0.24 240)'), undefined)
    assert.equal(parseRgb('none'), undefined)
  })
})

describe('sameColor', () => {
  test('allows one step of 8-bit rounding and 1% of alpha', () => {
    assert.ok(sameColor([13, 110, 253, 1], [14, 109, 253, 1]))
    assert.ok(sameColor([0, 0, 0, 0.175], [0, 0, 0, 0.18]))
  })

  test('tells two steps and another alpha apart', () => {
    assert.equal(sameColor([13, 110, 253, 1], [15, 110, 253, 1]), false)
    assert.equal(sameColor([0, 0, 0, 0.175], [0, 0, 0, 0.25]), false)
  })
})

describe('sameLength', () => {
  test('compares computed pixels within a quarter of a pixel', () => {
    assert.ok(sameLength('6px', '6.2px'))
    assert.equal(sameLength('6px', '8px'), false)
    assert.equal(sameLength('auto', '8px'), false)
  })
})

test('normalizeText ignores quote style and spacing', () => {
  assert.equal(normalizeText('system-ui,  "Segoe UI"'), normalizeText('system-ui, \'Segoe UI\''))
})

describe('the lists', () => {
  test('every token pairs a v5 property with a v6 one of the same kind set', () => {
    for (const [v5, v6, kind] of TOKENS) {
      assert.match(v5, /^--bs-/)
      assert.match(v6, /^--bs-/)
      assert.ok(['color', 'length', 'text', 'shadow'].includes(kind), `${v5}: ${kind}`)
    }

    assert.equal(new Set(TOKENS.map(([v5]) => v5)).size, TOKENS.length, 'a v5 property is listed twice')
  })

  test('every probe has its markup in both versions and a #probe to measure', () => {
    assert.equal(new Set(PROBES.map(({ name }) => name)).size, PROBES.length, 'a probe name is used twice')
    for (const probe of PROBES) {
      assert.match(probe.v5, /id="probe"/, probe.name)
      assert.match(probe.v6, /id="probe"/, probe.name)
      assert.ok(probe.props.length > 0, probe.name)
    }
  })
})
