// src/js/config-composition.js, the parser of `?config=base+layer…` that the
// toolbar, the home, compare and matrix pages and scripts/matrix.mjs share.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  describeConfig, joinConfig, parseConfig, splitConfig
} from '../../src/js/config-composition.js'

const configs = [
  { name: 'default', tokensOnly: true, prefix: 'bs-' },
  { name: 'square', tokensOnly: false, prefix: 'bs-' },
  { name: 'dark-first', tokensOnly: true, prefix: 'bs-' },
  { name: 'serif', tokensOnly: true, prefix: 'bs-' },
  { name: 'prefix-x', tokensOnly: false, prefix: 'x-' }
]

describe('splitConfig', () => {
  test('reads +, %2B as decoded and spaces the same way', () => {
    assert.deepEqual(splitConfig('square+dark-first'), ['square', 'dark-first'])
    assert.deepEqual(splitConfig(new URLSearchParams('config=square+dark-first').get('config')), ['square', 'dark-first'])
    assert.deepEqual(splitConfig(new URLSearchParams('config=square%2Bdark-first').get('config')), ['square', 'dark-first'])
    assert.deepEqual(splitConfig(' square  dark-first '), ['square', 'dark-first'])
    assert.deepEqual(splitConfig(null), [])
  })
})

describe('parseConfig', () => {
  test('a single config, or nothing, is a base without layers', () => {
    assert.deepEqual(parseConfig('square', configs), {
      base: 'square', layers: [], dropped: [], value: 'square'
    })
    assert.deepEqual(parseConfig('', configs), {
      base: 'working', layers: [], dropped: [], value: 'working'
    })
    assert.equal(parseConfig('working', configs).value, 'working')
  })

  test('the first name is the base, tokens-only configs after it are layers, in order', () => {
    const parsed = parseConfig('square dark-first+serif', configs)
    assert.equal(parsed.base, 'square')
    assert.deepEqual(parsed.layers, ['dark-first', 'serif'])
    assert.deepEqual(parsed.dropped, [])
    assert.equal(parsed.value, 'square+dark-first+serif')
    assert.equal(parseConfig('working+dark-first', configs).value, 'working+dark-first')
  })

  test('a layer that is not tokens-only is dropped with its reason', () => {
    const parsed = parseConfig('dark-first+square', configs)
    assert.equal(parsed.value, 'dark-first')
    assert.equal(parsed.dropped.length, 1)
    assert.equal(parsed.dropped[0].name, 'square')
    assert.match(parsed.dropped[0].reason, /not tokens-only/)
  })

  test('a base with another prefix takes no layer', () => {
    const parsed = parseConfig('prefix-x+dark-first', configs)
    assert.equal(parsed.value, 'prefix-x')
    assert.match(parsed.dropped[0].reason, /prefix/)
  })

  test('unknown names, duplicates and the working copy as a layer are dropped', () => {
    const parsed = parseConfig('nope+dark-first+dark-first+working+missing', configs)
    assert.equal(parsed.base, 'working')
    assert.deepEqual(parsed.layers, ['dark-first'])
    assert.deepEqual(parsed.dropped.map(({ name }) => name), ['nope', 'dark-first', 'working', 'missing'])
    assert.equal(parseConfig('dark-first+dark-first', configs).value, 'dark-first')
  })
})

describe('joinConfig and describeConfig', () => {
  test('join a base and layers, and show them for people', () => {
    assert.equal(joinConfig('square', ['dark-first']), 'square+dark-first')
    assert.equal(joinConfig('', []), 'working')
    assert.equal(describeConfig(parseConfig('square+dark-first', configs)), 'square + dark-first')
    assert.equal(describeConfig(parseConfig('working+serif', configs), 'src/styles'), 'src/styles + serif')
  })
})
