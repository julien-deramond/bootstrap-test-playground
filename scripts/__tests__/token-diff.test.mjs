// src/js/token-diff.js, the token diff of the compare view. Reading the tokens
// needs a browser: the "compare view diff tokens" smoke tests cover it.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { diffTokens, stripPrefix } from '../../src/js/token-diff.js'

describe('stripPrefix', () => {
  test('removes the prefix from the start of a name only', () => {
    assert.equal(stripPrefix('--bs-radius-1', 'bs-'), '--radius-1')
    assert.equal(stripPrefix('--x-radius-1', 'x-'), '--radius-1')
    assert.equal(stripPrefix('--radius-1', ''), '--radius-1')
    assert.equal(stripPrefix('--bd-bs-gap', 'bs-'), '--bd-bs-gap')
  })

  test('keeps a name that carries another prefix whole', () => {
    assert.equal(stripPrefix('--bs-primary-base', 'x-'), '--bs-primary-base')
    assert.equal(stripPrefix('--bs-primary-base', ''), '--bs-primary-base')
  })
})

describe('diffTokens', () => {
  test('lists what changed and what only one side has, in order', () => {
    const a = new Map([['--radius-2', '1px'], ['--radius-1', '0'], ['--info', 'red'], ['--same', '1']])
    const b = new Map([['--same', '1'], ['--brand', 'blue'], ['--radius-1', '4px'], ['--radius-2', '8px']])
    assert.deepEqual(diffTokens(a, b), {
      changed: [{ name: '--radius-2', from: '1px', to: '8px' }, { name: '--radius-1', from: '0', to: '4px' }],
      onlyA: [{ name: '--info', value: 'red' }],
      onlyB: [{ name: '--brand', value: 'blue' }]
    })
  })

  test('the same tokens differ in nothing', () => {
    const tokens = new Map([['--radius-1', '0']])
    assert.deepEqual(diffTokens(tokens, new Map(tokens)), { changed: [], onlyA: [], onlyB: [] })
  })
})
