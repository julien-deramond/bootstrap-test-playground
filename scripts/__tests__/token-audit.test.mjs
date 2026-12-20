import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import postcss from 'postcss'
import {
  analyze, familiesOf, matchesKnown, readsIn, recordsOf, unprefixWith
} from '../lib/token-audit.mjs'

const audit = (css, prefix = 'bs-') => analyze(recordsOf([postcss.parse(css)]), unprefixWith(prefix))
const kinds = ({ findings }) => findings.map(({ kind, token }) => `${kind} ${token}`)

describe('token audit', () => {
  test('finds undefined, hook, unused and foreign tokens', () => {
    const result = audit(`
      :root { --bs-gap: 1rem; --bs-unused: 0; }
      .chip { --bs-chip-bg: red; background: var(--bs-chip-bg); }
      .nav-link { color: var(--bs-chip-bg); }
      .alert { margin: var(--bs-gap); padding: var(--bs-alert-padding); color: var(--bs-alert-color, inherit); }
    `)
    assert.deepEqual(kinds(result), [
      'hook --alert-color',
      'undefined --alert-padding',
      'foreign --chip-bg',
      'unused --unused'
    ])
  })

  test('reads the token of a fallback as one without a fallback', () => {
    assert.deepEqual(readsIn('var(--a, var(--b))'), [{ name: '--a', fallback: true }, { name: '--b', fallback: false }])
  })

  test('keeps the layer and the at-rules of each declaration', () => {
    const { defined, reads } = audit('@layer components { @media (min-width: 768px) { .btn { --bs-btn-gap: 0; gap: var(--bs-btn-gap); } } }')
    assert.deepEqual(defined.get('--btn-gap'), [{
      selector: '.btn', where: '', value: '0', layer: 'components', context: '@media (min-width: 768px)'
    }])
    assert.equal(reads.get('--btn-gap')[0].prop, 'gap')
  })

  test('takes registered properties as defined and global', () => {
    const result = audit('@property --bs-bc { syntax: "*"; inherits: true; } .border { border-color: var(--bs-bc); }')
    assert.deepEqual(kinds(result), [])
    assert.equal(result.defined.get('--bc')[0].selector, '@property')
  })

  test('strips the config\'s prefix, or none', () => {
    assert.deepEqual([...audit(':root { --x-gap: 0; } a { gap: var(--x-gap); }', 'x-').defined.keys()], ['--gap'])
    assert.deepEqual([...audit(':root { --gap: 0; } a { gap: var(--gap); }', '').defined.keys()], ['--gap'])
  })

  test('names class families like the audit', () => {
    assert.deepEqual(familiesOf('.accordion-sm .accordion-header'), ['accordion', 'accordion'])
    assert.deepEqual(familiesOf(String.raw`.md\:table-stacked`), ['table'])
  })

  test('matches known entries by kind, token or pattern, and config', () => {
    const finding = { kind: 'unused', token: '--blue-100' }
    assert.equal(matchesKnown({ kind: 'unused', pattern: /^--[a-z]+-\d{3}$/ }, finding, ['default']), true)
    assert.equal(matchesKnown({ kind: 'unused', tokens: ['--blue-100'], configs: ['brand'] }, finding, ['default']), false)
    assert.equal(matchesKnown({ kind: 'hook', tokens: ['--blue-100'] }, finding, ['default']), false)
  })
})
