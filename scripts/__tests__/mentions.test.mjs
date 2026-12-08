// How a twbs/bootstrap pull request mentions a tracking issue: the status
// sweep only closes the issue on a real fix (scripts/lib/mentions.mjs).
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { defuseClosingKeywords, mentionOf } from '../lib/mentions.mjs'

const repo = 'julien-deramond/bootstrap-test-playground'

// Abridged from twbs/bootstrap#43305 and #43313, which wrongly closed #9,
// #173, #177 and #186.
const range = `Fixes #43126, fixes #43142. Closes #43127. Closes #43166.

Fixes ${repo}#133.

Addresses the Range portions of ${repo}#9 and ${repo}#177.

Refs #43098 and #43256 for framework-wide prefix support.`

const datepicker = `Fixes ${repo}#139.
Fixes ${repo}#155.

Addresses the Datepicker portion of #43170. Toast and the Anchor Positioning proposal remain open there.

Addresses the Datepicker portions of ${repo}#173, ${repo}#186, and ${repo}#208.`

describe('mentionOf', () => {
  test('a closing keyword is a fix', () => {
    assert.equal(mentionOf(range, repo, 133), 'fix')
    assert.equal(mentionOf(datepicker, repo, 155), 'fix')
    assert.equal(mentionOf(`Resolves: https://github.com/${repo}/issues/42`, repo, 42), 'fix')
    assert.equal(mentionOf(`fixed ${repo}#42`, repo, 42), 'fix')
  })

  test('a list after a closing keyword is a fix for each item', () => {
    const text = `Fixes ${repo}#1, ${repo}#2 and ${repo}#3.`
    for (const number of [1, 2, 3]) {
      assert.equal(mentionOf(text, repo, number), 'fix', `#${number}`)
    }
  })

  test('"addresses the … portions of" is partial', () => {
    for (const number of [9, 177]) {
      assert.equal(mentionOf(range, repo, number), 'partial', `#${number}`)
    }

    for (const number of [173, 186, 208]) {
      assert.equal(mentionOf(datepicker, repo, number), 'partial', `#${number}`)
    }

    assert.equal(mentionOf(`Fixes the nav part of ${repo}#9.`, repo, 9), 'partial')
  })

  test('a fix anywhere wins over a partial mention', () => {
    assert.equal(mentionOf(`Addresses part of ${repo}#9.\n\nFollow-up: fixes ${repo}#9.`, repo, 9), 'fix')
  })

  test('any other reference is a mention', () => {
    assert.equal(mentionOf(`Refs ${repo}#9.`, repo, 9), 'mention')
    assert.equal(mentionOf(`See https://github.com/${repo}/issues/9 for a reproduction.`, repo, 9), 'mention')
    // twbs/bootstrap#43417: no closing keyword, so not a fix either.
    assert.equal(mentionOf(`Addresses the OTP font weight in ${repo}#186.`, repo, 186), 'mention')
  })

  test('no reference to the issue is null', () => {
    assert.equal(mentionOf(range, repo, 13), null)
    assert.equal(mentionOf('Fixes #9.', repo, 9), null, 'a twbs/bootstrap issue')
    assert.equal(mentionOf(`Fixes ${repo}#90.`, repo, 9), null)
    assert.equal(mentionOf(null, repo, 9), null)
  })
})

describe('defuseClosingKeywords', () => {
  const report = [
    'The weekly status sweep closed #9, #173 and #177.',
    `- #9 linked from twbs/bootstrap#43305 (Fixes #43126: Range), closed ${repo}#173`,
    '- Resolves: #5, fixed twbs/bootstrap#7, closes https://github.com/twbs/bootstrap/issues/8',
    '- #9 fixed upstream in twbs/bootstrap#43305 (pull request), closed without a fix'
  ].join('\n')
  const out = defuseClosingKeywords(report)

  test('no closing keyword leads to a reference', () => {
    assert.doesNotMatch(out, /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:[\w.-]+\/[\w.-]+)?#\d+/i)
    assert.doesNotMatch(out, /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+https:\/\/github\.com/i)
  })

  test('the references and the other words stay', () => {
    assert.match(out, /closed issue #9, #173 and #177/)
    assert.match(out, /fixed upstream in twbs\/bootstrap#43305/)
    assert.match(out, /closed without a fix/)
    assert.equal(defuseClosingKeywords('Nothing new.'), 'Nothing new.')
  })
})
