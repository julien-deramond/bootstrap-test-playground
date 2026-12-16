// How two stylesheets compare declaration by declaration, for
// `npm run diff-config`, the toolbar's "What it changes" list and
// `npm run diff-bootstrap` (scripts/lib/css-diff.mjs).
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  bootstrapTokens, compareMaps, declarations, diffDeclarations, unprefix
} from '../lib/css-diff.mjs'

const bootstrap = `
:root, :host { --bs-radius-1: .125rem; --bs-body-bg: var(--bs-white); }
@layer components {
  .btn { --bs-btn-padding-x: 1rem; padding-inline: var(--bs-btn-padding-x); }
  @media (width >= 576px) { .btn { --bs-btn-padding-x: 1.5rem; } }
}
`

const diff = (a, b) => diffDeclarations(declarations(a), declarations(b))

describe('unprefix', () => {
  test('strips the prefix from names and var() references', () => {
    assert.equal(unprefix('--x-radius', 'x-'), '--radius')
    assert.equal(unprefix('var(--x-radius, var(--x-gap))', 'x-'), 'var(--radius, var(--gap))')
  })

  test('leaves other names alone', () => {
    assert.equal(unprefix('var(--bd-accent)', 'bs-'), 'var(--bd-accent)')
    assert.equal(unprefix('--radius', ''), '--radius')
  })
})

describe('diffDeclarations', () => {
  test('a tokens.css override on :root changes the token Bootstrap sets on :root, :host', () => {
    const { tokens } = diff([{ css: bootstrap }], [{ css: bootstrap }, { css: ':root { --bs-radius-1: .5rem; }' }])
    assert.deepEqual(tokens, {
      added: [],
      removed: [],
      changed: [{
        context: '', selector: ':root', name: '--radius-1', from: '0.125rem', to: '0.5rem'
      }]
    })
  })

  test('another prefix compares with --bs-', () => {
    const prefixed = bootstrap.replace(/--bs-/g, '--x-')
    const result = diff([{ css: bootstrap }], [{ css: prefixed, prefix: 'x-' }])
    assert.deepEqual(result.tokens, { added: [], removed: [], changed: [] })
    assert.deepEqual(result.rules, { added: [], removed: [], changed: [] })
  })

  test('keys declarations by their at-rules', () => {
    const changed = bootstrap.replace('1.5rem', '2rem')
    const { tokens } = diff([{ css: bootstrap }], [{ css: changed }])
    assert.deepEqual(tokens.changed, [{
      context: '@layer components > @media (width >= 576px)', selector: '.btn', name: '--btn-padding-x', from: '1.5rem', to: '2rem'
    }])
  })

  test('groups the other declarations by rule', () => {
    const changed = `${bootstrap.replace('padding-inline: var(--bs-btn-padding-x);', 'padding-inline: 0; color: red;')}
      .extra { display: none; }`
    const { rules } = diff([{ css: bootstrap }], [{ css: changed }])
    assert.deepEqual(rules.added, [{ context: '', selector: '.extra', declarations: { display: 'none' } }])
    assert.deepEqual(rules.removed, [])
    assert.deepEqual(rules.changed, [{
      context: '@layer components',
      selector: '.btn',
      added: { color: 'red' },
      removed: {},
      changed: { 'padding-inline': { from: 'var(--btn-padding-x)', to: '0' } }
    }])
  })
})

describe('bootstrapTokens', () => {
  test('keys --bs-* tokens by selector, the way diff-bootstrap reports them', () => {
    const before = bootstrapTokens(bootstrap)
    const after = bootstrapTokens(bootstrap.replace('.125rem', '.25rem'))
    assert.equal(before.get('--bs-radius-1 on :root, :host'), '.125rem')
    assert.deepEqual(compareMaps(before, after).changed, [{ key: '--bs-radius-1 on :root, :host', before: '.125rem', entry: '.25rem' }])
  })
})
