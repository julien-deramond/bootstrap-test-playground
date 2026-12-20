// The pure parts of src/js/tokens/rules.js, the rule walker the token
// inspector builds on: selector specificity, state stripping, var() parsing
// and the cascade order. Reading the stylesheets needs a browser: the smoke
// spec tests/smoke/token-inspector.spec.js covers it.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  cascadeCompare, declarations, specificity, splitTopLevel, stripStates, substitute, varReferences
} from '../../src/js/tokens/rules.js'

describe('specificity', () => {
  for (const [selector, expected] of [
    ['.btn', [0, 1, 0]],
    ['button', [0, 0, 1]],
    ['*', [0, 0, 0]],
    ['#main .nav > a:hover', [1, 2, 1]],
    ['.btn::before', [0, 1, 1]],
    ['.btn:before', [0, 1, 1]],
    ['[type="button"]:not(:disabled)', [0, 2, 0]],
    ['.chip:is(:any-link, button, #x)', [1, 1, 0]],
    [':where(.a, #b) .c', [0, 1, 0]],
    ['li:nth-child(2n of .item)', [0, 2, 1]],
    ['.btn-group-sm > [class*="btn-"]', [0, 2, 0]],
    [':root', [0, 1, 0]],
    ['svg|rect', [0, 0, 1]]
  ]) {
    test(selector, () => assert.deepEqual(specificity(selector), expected))
  }
})

describe('stripStates', () => {
  test('removes states and pseudo-elements outside parentheses', () => {
    assert.deepEqual(stripStates('.btn-solid:hover'), { selector: '.btn-solid', states: ['hover'] })
    assert.deepEqual(stripStates('.btn:focus-visible::after'), { selector: '.btn', states: ['focus-visible', '::after'] })
    assert.deepEqual(stripStates('.chip:not(:hover):active'), { selector: '.chip:not(:hover)', states: ['active'] })
  })

  test('keeps a compound that only had a state', () => {
    assert.deepEqual(stripStates('.nav :focus'), { selector: '.nav *', states: ['focus'] })
    assert.deepEqual(stripStates('::placeholder'), { selector: '*', states: ['::placeholder'] })
  })

  test('leaves other selectors alone', () => {
    assert.deepEqual(stripStates('.btn, [data-x="a:hover"]'), { selector: '.btn, [data-x="a:hover"]', states: [] })
  })
})

describe('var() parsing', () => {
  test('references with fallbacks, nested ones left in the fallback', () => {
    assert.deepEqual(varReferences('var(--btn-bg, var(--bg-2))'), [{ name: '--btn-bg', fallback: 'var(--bg-2)' }])
    assert.deepEqual(varReferences('var(--a) solid var(--b)'), [{ name: '--a', fallback: null }, { name: '--b', fallback: null }])
    assert.deepEqual(varReferences('calc(var(--x) * 2)'), [{ name: '--x', fallback: null }])
    assert.deepEqual(varReferences('oklch(from var(--theme-bg) calc(l * .9) c h)'), [{ name: '--theme-bg', fallback: null }])
  })

  test('substitute', () => {
    const values = { '--a': '1px', '--c': 'red' }
    const resolve = name => values[name] ?? null
    assert.equal(substitute('var(--a) solid var(--c)', resolve), '1px solid red')
    assert.equal(substitute('var(--b, var(--c))', resolve), 'red')
    assert.equal(substitute('var(--b)', resolve), null)
  })

  test('declarations keep shorthands and !important', () => {
    assert.deepEqual(declarations({ cssText: '--x: var(--y); padding: var(--a) var(--b); color: red !important; content: "a;b"' }), [
      { name: '--x', value: 'var(--y)', important: false },
      { name: 'padding', value: 'var(--a) var(--b)', important: false },
      { name: 'color', value: 'red', important: true },
      { name: 'content', value: '"a;b"', important: false }
    ])
  })

  test('splitTopLevel', () => {
    assert.deepEqual(splitTopLevel('.a, :is(.b, .c), [x=","]'), ['.a', ':is(.b, .c)', '[x=","]'])
  })
})

describe('cascadeCompare', () => {
  const base = { important: false, inline: false, layerRank: 0, specificity: [0, 1, 0], order: 0 }
  const unlayered = Number.POSITIVE_INFINITY
  const wins = (x, y) => cascadeCompare({ ...base, ...x }, { ...base, ...y }) > 0

  test('normal declarations: unlayered, then later layers, then specificity, then order', () => {
    assert.ok(wins({ layerRank: unlayered }, { layerRank: 7, specificity: [1, 0, 0] }))
    assert.ok(wins({ layerRank: 7 }, { layerRank: 3, specificity: [1, 0, 0] }))
    assert.ok(wins({ specificity: [0, 2, 0] }, { order: 9 }))
    assert.ok(wins({ order: 9 }, { order: 1 }))
    assert.ok(wins({ inline: true, layerRank: unlayered }, { layerRank: unlayered, specificity: [1, 0, 0] }))
  })

  test('!important: first layer wins, unlayered last, over every normal one', () => {
    assert.ok(wins({ important: true, layerRank: 0 }, { important: true, layerRank: 5 }))
    assert.ok(wins({ important: true, layerRank: 5 }, { important: true, layerRank: unlayered }))
    assert.ok(wins({ important: true, layerRank: unlayered }, { inline: true, layerRank: unlayered }))
  })
})
