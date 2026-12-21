// The token editor's logic (src/js/token-edits.js): groups, kinds and the two
// exports, root and component tokens. The `with ()` block is compiled for real, against the Bootstrap
// under test, to check it produces the edited values with complete maps.
import assert from 'node:assert/strict'
import path from 'node:path'
import { describe, test } from 'node:test'
import { compileSource } from '../lib/compile.mjs'
import { repoRoot } from '../__fixtures__/tree.mjs'
import { readTokenMaps, tokenMapIndex } from '../lib/token-maps.mjs'
import { tokenSources } from '../lib/token-sources.mjs'
import {
  addPrefix, componentGroupOf, componentRule, editability, groupOf, isPalette, LAYER_STATEMENT, lightDark, ruleKey, sassRoute, selectorKey, splitTopLevel, stripPrefix, tokenKind, tokenNotes, tokensCss, withBlock
} from '../../src/js/token-edits.js'

const THEMES = ['primary', 'accent', 'success', 'danger', 'warning', 'info', 'inverse', 'secondary']

// Unlayered `:root` custom properties of a compiled stylesheet, unprefixed.
const rootTokens = css => {
  const tokens = {}
  css.root.walkRules(rule => {
    if (rule.parent.type === 'root' && /:root/.test(rule.selector)) {
      rule.walkDecls(/^--bs-/, decl => {
        tokens[decl.prop.slice('--bs-'.length)] = stripPrefix(decl.value, 'bs-')
      })
    }
  })
  return tokens
}

describe('token kinds and groups', () => {
  test('classifies tokens from their name and value', () => {
    assert.equal(tokenKind('radius-5', '.5rem'), 'length')
    assert.equal(tokenKind('radius-0', '0'), 'length')
    assert.equal(tokenKind('bg-body', 'light-dark(var(--white), var(--gray-975))'), 'light-dark')
    assert.equal(tokenKind('primary-bg', 'var(--blue-500)', THEMES), 'color')
    assert.equal(tokenKind('border-width', '1px'), 'length')
    assert.equal(tokenKind('border-style', 'solid'), 'text')
    assert.equal(tokenKind('body-line-height', '1.5'), 'number')
    assert.equal(tokenKind('font-weight-bold', '700'), 'number')
    assert.equal(tokenKind('body-font-family', '-apple-system, sans-serif'), 'font')
    assert.equal(tokenKind('link-decoration', 'underline'), 'keyword')
    assert.equal(tokenKind('breakpoint-md', '768px'), 'readonly')
    assert.equal(tokenKind('box-shadow-sm', '0 1px 2px red'), 'text')
  })

  test('groups follow the markers of _root.scss, and the rest is Other', () => {
    assert.equal(groupOf('border-color', THEMES), 'border')
    assert.equal(groupOf('border-subtle', THEMES), 'surfaces')
    assert.equal(groupOf('primary-fg-emphasis', THEMES), 'theme')
    assert.equal(groupOf('spacer', THEMES), 'spacers')
    assert.equal(groupOf('btn-input-sm-gap', THEMES), 'forms')
    assert.equal(groupOf('link-color', THEMES), 'other')
  })

  test('palette steps are not root tokens to edit', () => {
    assert.ok(isPalette('blue-500'))
    assert.ok(isPalette('gray-025'))
    assert.equal(isPalette('spacer-10'), false)
    assert.equal(isPalette('radius-5'), false)
  })

  test('splits light-dark() pairs and top-level lists', () => {
    assert.deepEqual(lightDark('light-dark(color-mix(in oklch, red, blue), var(--x))'), { light: 'color-mix(in oklch, red, blue)', dark: 'var(--x)' })
    assert.equal(lightDark('var(--x)'), undefined)
    assert.deepEqual(splitTopLevel('a, "b, c", f(d, e)'), ['a', '"b, c"', 'f(d, e)'])
  })

  test('adds and strips the prefix of var() references', () => {
    assert.equal(addPrefix('light-dark(var(--gray-100), var( --gray-900))', 'x-'), 'light-dark(var(--x-gray-100), var(--x-gray-900))')
    assert.equal(stripPrefix('var(--x-gray-100)', 'x-'), 'var(--gray-100)')
    assert.equal(addPrefix('var(--a)', ''), 'var(--a)')
  })

  test('notes what a live edit cannot move', () => {
    assert.ok(tokenNotes('spacer-3').some(note => note.issue === 332))
    assert.ok(tokenNotes('spacer').some(note => note.issue === 333))
    assert.ok(tokenNotes('radius-pill').some(note => note.issue === 176))
    assert.ok(tokenNotes('primary-bg', THEMES).some(note => /primary hue/.test(note.text)))
  })
})

describe('exports', () => {
  test('tokens.css is an unprefixed :root block naming its base', () => {
    const css = tokensCss({ 'radius-5': '0', 'bg-body': 'light-dark(var(--white), var(--gray-950))', 'breakpoint-md': '1px' }, { base: 'compact' })
    assert.match(css, /the compact config/)
    assert.match(css, /:root \{\n {2}--radius-5: 0;\n {2}--bg-body: light-dark\(var\(--white\), var\(--gray-950\)\);\n\}/)
    assert.doesNotMatch(css, /breakpoint/)
  })

  test('a composition names its base and layers, and the with () block keeps the layers out', () => {
    assert.match(tokensCss({ 'radius-5': '0' }, { base: 'square', layers: ['dark-first'] }), /on top of the square \+ dark-first composition/)
    assert.match(tokensCss({ 'radius-5': '0' }, { base: 'working', layers: ['dark-first'] }), /on top of the src\/styles\/ \+ dark-first composition/)
    const block = withBlock({ 'radius-5': '0' }, { base: 'square', layers: ['dark-first', 'compact'] })
    assert.match(block, /square \+ dark-first \+ compact composition/)
    assert.match(block, /tokens\.css of dark-first, compact: keep loading them after the compiled CSS/)
  })

  test('routes generated tokens to the map that owns them', () => {
    assert.deepEqual(sassRoute('radius-5'), { map: '$radii', key: '5', numeric: true })
    assert.deepEqual(sassRoute('primary-bg', THEMES), { map: '$theme-colors', key: 'primary', sub: 'bg' })
    assert.deepEqual(sassRoute('line-height-lg'), { map: '$font-sizes', key: 'lg', sub: 'line-height' })
    assert.deepEqual(sassRoute('border-color'), { map: '$root-tokens', key: '--border-color' })
    assert.deepEqual(sassRoute('border-subtle'), { map: '$theme-borders', key: 'subtle' })
    assert.deepEqual(sassRoute('heading-line-height'), { map: '$type-tokens', key: '--heading-line-height' })
    assert.equal(sassRoute('radius-pill'), undefined)
  })

  test('the with () block compiles to the edited values and keeps the rest', async () => {
    const bootstrapDir = path.join(repoRoot, 'node_modules/bootstrap')
    const defaults = rootTokens(await compileSource('@use "bootstrap/scss/bootstrap";', { bootstrapDir }))
    const edits = {
      'radius-5': '0',
      'primary-bg': 'var(--teal-600)',
      'font-size-lg': '1.5rem',
      'box-shadow-sm': '0 1px 2px red, 0 2px 4px blue',
      'body-font-size': '1.125rem',
      'body-font-family': '"Noto Serif", Georgia, serif',
      'bg-1': 'light-dark(var(--gray-050), var(--gray-900))',
      'z-menu': '2000',
      'radius-pill': '1rem'
    }
    const block = withBlock(edits, { tokens: defaults, themes: THEMES, base: 'default' })
    assert.match(block, /--radius-pill` has no Sass option/)
    assert.match(block, /\$radii` also moves/)

    const tokens = rootTokens(await compileSource(block, { bootstrapDir }))
    assert.equal(tokens['radius-5'], '0')
    assert.equal(tokens['primary-bg'], 'var(--teal-600)')
    assert.equal(tokens['font-size-lg'], '1.5rem')
    assert.equal(tokens['box-shadow-sm'], '0 1px 2px red, 0 2px 4px blue')
    assert.equal(tokens['body-font-size'], '1.125rem')
    assert.equal(tokens['body-font-family'], '\'Noto Serif\', Georgia, serif')
    assert.equal(tokens['bg-1'], 'light-dark(var(--gray-050), var(--gray-900))')
    assert.equal(tokens['z-menu'], '2000')

    // Complete sub-maps and whole maps: nothing else moved or went missing.
    for (const name of ['primary-base', 'primary-focus-ring', 'line-height-lg', 'box-shadow', 'box-shadow-lg', 'z-toast', 'bg-2', 'radius-4']) {
      assert.equal(tokens[name], defaults[name], name)
    }

    assert.deepEqual(Object.keys(tokens).sort(), Object.keys(defaults).sort())
  })

  test('says when the config has its own with () or the CSS comes from dist', () => {
    const block = withBlock({ 'radius-5': '0' }, { base: 'compact', tokensOnly: false, dist: true })
    assert.match(block, /compact config has its own `with/)
    assert.match(block, /CSS from dist/)
    assert.equal(withBlock({}, {}).includes('@use "bootstrap/scss/bootstrap";'), true)
  })
})

const BUTTON_LIST = '.btn, .btn-link, .btn-icon, .btn-solid, .btn-outline, .btn-subtle, .btn-text'
const LAYERS = LAYER_STATEMENT.slice('@layer '.length, -1).split(', ')

describe('component tokens', () => {
  test('compares selectors and rules as the CSSOM and PostCSS write them', () => {
    assert.equal(selectorKey('.btn-sm,\n.btn-group-sm > [class*=btn-]'), selectorKey('.btn-sm, .btn-group-sm>[class*="btn-"]'))
    assert.notEqual(ruleKey({ selector: '.prose' }), ruleKey({ selector: '.prose', conditions: ['@media (width >= 1024px)'] }))
    assert.equal(ruleKey({ selector: '.a', conditions: ['@media (width>=1024px)'] }), ruleKey({ selector: '.a', conditions: ['@media (width >= 1024px)'] }))
  })

  test('groups state tokens apart', () => {
    assert.equal(componentGroupOf('btn-hover-bg'), 'hover')
    assert.equal(componentGroupOf('btn-active-border-color'), 'active')
    assert.equal(componentGroupOf('btn-disabled-opacity'), 'disabled')
    assert.equal(componentGroupOf('btn-padding-x'), 'rest')
  })

  test('says which layers an edit in @layer custom can\'t reach', () => {
    assert.deepEqual(editability({ layer: 'components', selector: '.btn' }, LAYERS), { editable: true })
    assert.equal(editability({ layer: 'helpers', selector: '.icon-link' }, LAYERS).editable, false)
    assert.match(editability({ layer: 'utilities', selector: '.bg-1' }, LAYERS).reason, /after `custom`/)
    assert.equal(editability({ layer: null, selector: '.fade' }, LAYERS).issue, 149)
    // No layer order read: Bootstrap's.
    assert.equal(editability({ layer: 'helpers', selector: '.vstack' }).editable, false)
  })

  test('writes a rule in its conditions, with the page\'s prefix', () => {
    assert.equal(
      componentRule({ selector: '.prose', conditions: ['@media (width >= 1024px)'], tokens: { 'btn-padding-x': 'var(--spacer-4)' } }, { prefix: 'x-' }),
      '@media (width >= 1024px) {\n  .prose {\n    --x-btn-padding-x: var(--x-spacer-4);\n  }\n}'
    )
  })

  test('tokens.css puts component edits in @layer custom, with the rules they win over', () => {
    const css = tokensCss({}, {
      components: [{ selector: BUTTON_LIST, tokens: { 'btn-padding-x': '3rem' }, also: { 'btn-padding-x': ['.btn-sm, .btn-group-sm > [class*=btn-]'] } }]
    })
    assert.doesNotMatch(css, /:root/)
    assert.match(css, /@layer custom \{\n {2}\/\* Also wins over `\.btn-sm, \.btn-group-sm > \[class\*=btn-\]`, which set --btn-padding-x in an earlier layer\. \*\/\n {2}\.btn, /)
    assert.match(tokensCss({ 'radius-5': '0' }, { components: [{ selector: '.alert', tokens: { 'alert-padding-x': '0' } }] }), /:root \{\n {2}--radius-5: 0;\n\}\n\n@layer custom/)
  })

  test('the with () block goes through the map that writes the rule, and compiles to the live edit', async () => {
    const bootstrapDir = path.join(repoRoot, 'node_modules/bootstrap')
    const folder = path.join(repoRoot, 'configs/default')
    const { records, unprefix } = await tokenSources({ bootstrapDir, folders: [folder] }).collect(folder)
    const maps = readTokenMaps(bootstrapDir)
    assert.deepEqual(maps['$button-tokens'].keys.slice(0, 3), ['--btn-gap', '--btn-min-height', '--btn-padding-x'])
    assert.match(maps['$button-tokens'].at, /^bootstrap\/scss\/buttons\/_button\.scss:\d+$/)
    // A `null` key isn't written, so it doesn't keep the map from its rule.
    assert.ok(maps['$toast-tokens'].keys.includes('--toast-color'))
    const rules = tokenMapIndex(records, { maps, unprefix })
    const index = { maps, rules }
    const button = rules.find(rule => selectorKey(rule.selector) === selectorKey(BUTTON_LIST))
    assert.deepEqual(button.maps, ['$button-tokens'])
    assert.deepEqual(rules.find(rule => rule.selector === '.toast').maps, ['$toast-tokens'])
    const small = rules.find(rule => rule.selector.startsWith('.btn-sm'))
    assert.deepEqual(small.maps, [])
    assert.match(small.at, /buttons\/_button\.scss:\d+$/)

    const block = withBlock({}, {
      components: [
        { selector: BUTTON_LIST, tokens: { 'btn-padding-x': '3rem', 'btn-color': 'red' }, also: { 'btn-color': ['.btn-solid'] } },
        { selector: '.btn-sm, .btn-group-sm > [class*="btn-"]', tokens: { 'btn-padding-x': '1rem' } },
        { selector: '.btn-solid', from: BUTTON_LIST, tokens: { 'btn-gap': '0' } }
      ],
      index
    })
    assert.match(block, /\$button-tokens: \(\n {4}--btn-padding-x: 3rem,\n {4}--btn-color: red,\n {2}\),/)
    assert.match(block, /`\$button-tokens` sets `--btn-color` on `[^`]+` only: `\.btn-solid` set it again/)
    assert.match(block, /`--btn-padding-x` on `\.btn-sm, [^`]+`: no token map writes this rule \(it comes from bootstrap\/scss\/buttons\/_button\.scss:\d+\), keep it in tokens\.css\./)
    assert.match(block, /Sass has no map for a part of/)

    const compiled = await compileSource(block, { bootstrapDir })
    const declared = {}
    compiled.root.walkRules(rule => {
      if (selectorKey(rule.selector) === selectorKey(BUTTON_LIST)) {
        rule.walkDecls(/^--bs-btn-/, decl => {
          declared[decl.prop] = decl.value
        })
      }
    })
    assert.equal(declared['--bs-btn-padding-x'], '3rem')
    assert.equal(declared['--bs-btn-color'], 'red')
    assert.equal(declared['--bs-btn-gap'], 'var(--bs-btn-input-gap)')
  })

  test('without the index, says to keep the rule in tokens.css', () => {
    assert.match(withBlock({}, { components: [{ selector: '.alert', tokens: { 'alert-padding-x': '0' } }] }), /index isn't loaded/)
  })
})
