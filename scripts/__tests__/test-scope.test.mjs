import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { testScope } from '../lib/test-scope.mjs'

describe('testScope', () => {
  test('opens the token reference when its allowlist changes', () => {
    assert.deepEqual(testScope(['scripts/known-tokens.mjs'], 'smoke'), { full: false, configs: [], urls: ['/pages/tokens.html'] })
    assert.deepEqual(testScope(['scripts/known-tokens.mjs'], 'visual'), { full: false, configs: [], urls: [] })
  })

  test('leaves out the other scripts', () => {
    assert.deepEqual(testScope(['scripts/known-rtl.mjs'], 'console'), { full: false, configs: [], urls: [] })
  })
})
