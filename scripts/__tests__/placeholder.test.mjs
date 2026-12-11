import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { renderPlaceholder } from '../lib/placeholder.mjs'

describe('renderPlaceholder', () => {
  test('labels the image with its title and size by default', () => {
    const svg = renderPlaceholder({})
    assert.match(svg, /class="bd-placeholder-img"/)
    assert.match(svg, /aria-label="Placeholder: 100%x180"/)
    assert.match(svg, /role="img"/)
    assert.match(svg, /<title>Placeholder<\/title>/)
  })

  test('hides a placeholder without title and text from assistive technology', () => {
    const svg = renderPlaceholder({ title: false, text: false, class: 'card-img-top' })
    assert.match(svg, /aria-hidden="true"/)
    assert.match(svg, /class="bd-placeholder-img card-img-top"/)
    assert.doesNotMatch(svg, /<text|<title|role=/)
  })
})
