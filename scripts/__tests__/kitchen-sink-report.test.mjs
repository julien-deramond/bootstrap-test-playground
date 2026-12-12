import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { oneLineDiff, renderReport } from '../lib/kitchen-sink-report.mjs'

describe('oneLineDiff', () => {
  test('names the class that changed', () => {
    assert.equal(oneLineDiff('<a class="btn btn-ghost" href="#">', '<a class="btn btn-outline" href="#">'), '`btn-ghost` -> `btn-outline`')
  })

  test('says what was added or removed', () => {
    assert.equal(oneLineDiff('<p class="a">', '<p class="a b">'), 'added `b`')
    assert.equal(oneLineDiff('<p class="a b">', '<p class="a">'), 'removed `b`')
  })

  test('says when only the whitespace moved', () => {
    assert.equal(oneLineDiff('<p>  x</p>', '<p>\n x</p>'), 'whitespace only')
  })

  test('cuts a long difference', () => {
    assert.match(oneLineDiff('<p>', `<p ${'x'.repeat(100)}>`), /^added `x{57}\.\.\.`$/)
  })
})

describe('renderReport', () => {
  test('lists the three groups, with the diff of the changed ones', () => {
    const report = renderReport([
      { url: '/kitchen-sink/components-alert.html', id: 'new', markup: 'added', after: '<p>' },
      { url: '/kitchen-sink/components-alert.html', id: 'gone', markup: 'removed', before: '<p>' },
      {
        url: '/kitchen-sink/components-button.html', id: 'ghost', markup: 'changed', before: '<a class="btn-ghost">', after: '<a class="btn-outline">'
      }
    ])
    assert.match(report, /\*\*Added \(1\)\*\*\n\n- `components-alert\.html#new`\n/)
    assert.match(report, /\*\*Removed \(1\)\*\*\n\n- `components-alert\.html#gone`\n/)
    assert.match(report, /\*\*Changed \(1\)\*\*\n\n- `components-button\.html#ghost`: `btn-ghost` -> `btn-outline`\n/)
  })

  test('says so when nothing changed', () => {
    assert.match(renderReport([]), /No example was added, removed or changed/)
  })
})
