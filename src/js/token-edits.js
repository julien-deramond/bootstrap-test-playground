// What the token editor (src/js/token-editor.js) knows about root tokens, with
// no DOM, so the unit tests can run it: the groups and the kind of control of
// each token, what a runtime edit can't move, and the two exports, tokens.css
// and the Sass `with (…)` block.
//
// Tokens and edits are unprefixed (`radius-5`, `var(--blue-500)`), like the
// Sass source and a config's tokens.css, which go through the playground's
// PostCSS. public/playground-prefs.js adds the page's prefix when it applies
// the edits.
import knownEquivalence from '../../scripts/known-equivalence.mjs'

// The sub-keys of a `$theme-colors` entry (scss/_theme.scss).
export const THEME_KEYS = ['base', 'fg', 'fg-emphasis', 'bg', 'bg-subtle', 'bg-muted', 'border', 'focus-ring', 'contrast']

// The literal `--border-*` keys of `$root-tokens`. Every other `--border-<k>`
// comes from `$theme-borders`.
const ROOT_BORDER_TOKENS = new Set(['border-width', 'border-width-keyline', 'border-style', 'border-color', 'border-color-translucent'])

// The keys of `$type-tokens` (scss/content/_reboot.scss), which root outputs
// on `:root` too.
const TYPE_TOKEN = /^(heading-(margin-bottom|font-family|font-style|line-height)|paragraph-margin-bottom|legend-(margin-bottom|font-size|font-weight)|list-padding-x)$/

// A palette step (`blue-500`, `gray-025`): computed from `$colors` with
// color-mix() at compile time, so an edit would move that one step only. The
// editor leaves them out; values can still point to them.
export const isPalette = name => /^[a-z]+-\d{2,3}$/.test(name) && !/^(spacer|radius|z)-/.test(name)

// The theme a token belongs to (`primary-fg-emphasis` → primary, fg-emphasis).
export function themeKey(name, themes) {
  for (const theme of themes) {
    if (name.startsWith(`${theme}-`) && THEME_KEYS.includes(name.slice(theme.length + 1))) {
      return { theme, key: name.slice(theme.length + 1) }
    }
  }
}

// The groups mirror the `scss-docs-start` markers of scss/_root.scss, in its
// order. A token no group claims lands in Other, so one added upstream shows.
export const GROUPS = [
  { id: 'body', label: 'Body', match: name => name.startsWith('body-') },
  { id: 'border', label: 'Border', match: name => ROOT_BORDER_TOKENS.has(name) },
  { id: 'shadows', label: 'Shadows', match: name => /^(shadow-|box-shadow)/.test(name) },
  { id: 'transitions', label: 'Transitions', match: name => name.startsWith('transition-') },
  { id: 'focus', label: 'Focus', match: name => name.startsWith('focus-ring') },
  { id: 'forms', label: 'Forms and button sizes', match: name => /^(control|btn-input)-/.test(name) },
  { id: 'font-sizes', label: 'Font sizes', match: name => /^(font-size|line-height)-/.test(name) },
  { id: 'font-weights', label: 'Font weights', match: name => name.startsWith('font-weight-') },
  { id: 'theme', label: 'Theme colors', match: (name, themes) => Boolean(themeKey(name, themes)) },
  { id: 'surfaces', label: 'Backgrounds, foregrounds, borders', match: name => /^(bg|fg|border)-/.test(name) },
  { id: 'spacers', label: 'Spacers', match: name => /^spacer(-|$)/.test(name) },
  { id: 'radii', label: 'Radii', match: name => name.startsWith('radius-') },
  { id: 'breakpoints', label: 'Breakpoints', match: name => name.startsWith('breakpoint-') },
  { id: 'other', label: 'Other', match: () => true }
]

export const groupOf = (name, themes) => GROUPS.find(group => group.match(name, themes)).id

// Splits on `separator` outside parentheses and quotes.
export function splitTopLevel(value, separator = ',') {
  const parts = []
  let depth = 0
  let quote = ''
  let start = 0
  for (let index = 0; index < value.length; index++) {
    const char = value[index]
    if (quote) {
      quote = char === quote ? '' : quote
    } else if (char === '"' || char === '\'') {
      quote = char
    } else if (char === '(') {
      depth++
    } else if (char === ')') {
      depth--
    } else if (char === separator && depth === 0) {
      parts.push(value.slice(start, index).trim())
      start = index + 1
    }
  }

  parts.push(value.slice(start).trim())
  return parts
}

// `light-dark(a, b)` as `{ light, dark }`, when the whole value is one.
export function lightDark(value) {
  const match = /^light-dark\((.*)\)$/s.exec(value.trim())
  const parts = match ? splitTopLevel(match[1]) : []
  return parts.length === 2 ? { light: parts[0], dark: parts[1] } : undefined
}

const LENGTH = /^(-?\d*\.?\d+)(rem|em|px|%|ch|vw|vh)?$/
export const parseLength = value => {
  const [, number, unit = ''] = LENGTH.exec(value.trim()) ?? []
  return number === undefined ? undefined : { number: Number(number), unit }
}

const COLOR_VALUE = /^(#|rgba?\(|hsla?\(|oklch\(|oklab\(|lab\(|lch\(|color\(|color-mix\(|light-dark\(|transparent$|currentcolor$)/i
const COLOR_NAME = /(^|-)(color|bg|fg|border|contrast|base|focus-ring|black|white)$|^(bg|fg)-/

// The control a token gets, from its name and its default value. Every token
// also keeps a raw text field.
export function tokenKind(name, value, themes = []) {
  if (name.startsWith('breakpoint-')) {
    return 'readonly'
  }

  if (lightDark(value)) {
    return 'light-dark'
  }

  if (name === 'link-decoration') {
    return 'keyword'
  }

  if (/font-family$|^font-mono$/.test(name)) {
    return 'font'
  }

  if (name.startsWith('box-shadow') || name === 'focus-ring' || name === 'gradient' || name.includes('timing')) {
    return 'text'
  }

  if (themeKey(name, themes) || COLOR_NAME.test(name) || COLOR_VALUE.test(value.trim())) {
    return /width|style/.test(name) ? 'text' : 'color'
  }

  const length = parseLength(value)
  if (length && (length.unit || /^(spacer|radius)-/.test(name))) {
    return 'length'
  }

  if (length || /(line-height|font-weight|opacity|strength)/.test(name) || name.startsWith('z-')) {
    return 'number'
  }

  return 'text'
}

export const KEYWORDS = { 'link-decoration': ['underline', 'none', 'overline', 'line-through', 'underline dotted', 'underline wavy'] }

// The divergences between Sass and runtime that scripts/known-equivalence.mjs
// tracks, read from there so a fix upstream removes the note with its entry.
const diverges = pair => knownEquivalence.find(entry => entry.pair === pair)

// What a live edit of this token can't move, or what else sets it, for the
// panel. Each note is `{ text, issue? }`.
export function tokenNotes(name, themes = []) {
  const notes = []
  const theme = themeKey(name, themes)
  if (name === 'spacer' && diverges('spacer')) {
    notes.push({ text: '`--spacer-1` to `--spacer-12` don\'t follow it: they\'re computed from `$spacer` at compile time.', issue: diverges('spacer').issue })
  }

  if (/^spacer-\d/.test(name) && diverges('spacers')) {
    notes.push({ text: 'Doesn\'t reach the spacing utilities (`.p-3`) or the gutters, which write the Sass value.', issue: diverges('spacers').issue })
  }

  if (/^radius-\d/.test(name) && diverges('radius')) {
    notes.push({ text: 'Doesn\'t reach the `.rounded-*` utilities, which write the Sass value.', issue: diverges('radius').issue })
  }

  if (name === 'radius-pill') {
    notes.push({ text: 'No Sass option sets it, so the `with ()` export leaves it out.', issue: 176 })
  }

  if (name.startsWith('breakpoint-')) {
    notes.push({ text: 'Media queries are compiled: changing this token moves none of them.' })
  }

  if (name === 'shadow-strength') {
    notes.push({ text: 'Light and dark set their own value (1 and 2.4). An edit replaces both.' })
  }

  if (theme?.theme === 'primary') {
    notes.push({ text: 'The toolbar\'s primary hue sets this token too. An edit wins over it.' })
  }

  if (theme?.key === 'base') {
    notes.push({ text: 'Only recolors solid surfaces: the subtle backgrounds, borders and focus ring are their own tokens. *Remint from a hue* sets them all.' })
  }

  return notes
}

// Values as the playground's PostCSS expects them: `var(--x)` references
// carry the prefix on the page, not in what's stored or exported.
export const stripPrefix = (value, prefix) => (prefix ? value.replaceAll(`var(--${prefix}`, 'var(--') : value)
export const addPrefix = (value, prefix) => (prefix ? value.replace(/var\(\s*--/g, `var(--${prefix}`) : value)

// `layers` are the configs whose tokens.css goes on top of the base, as with
// `?config=square+dark-first` (src/js/config-composition.js).
const header = (base, layers = []) => {
  const where = layers.length > 0 ?
    `the ${[base === 'working' ? 'src/styles/' : base, ...layers].join(' + ')} composition` :
    (base === 'working' ? 'src/styles/' : `the ${base} config`)
  return `Token edits on top of ${where}, from the playground's token editor.`
}

// A `:root` block of the edited tokens, for a config's tokens.css. Breakpoints
// are left out: they move nothing at runtime.
export function tokensCss(edits, { base = 'working', layers = [] } = {}) {
  const lines = Object.entries(edits)
    .filter(([name]) => !name.startsWith('breakpoint-'))
    .map(([name, value]) => `  --${name}: ${value};`)
  return `/* ${header(base, layers)} */\n:root {\n${lines.join('\n')}\n}\n`
}

// Where each token lives in Bootstrap's Sass: the map that owns it, its key,
// and the sub-key in a nested map. `_root.scss` merges `$root-tokens` first,
// then its generation loops overwrite every generated key (#334), so a
// generated token has to go through its own map.
export function sassRoute(name, themes = []) {
  const match = (pattern, map, extra = {}) => {
    const [, key] = pattern.exec(name) ?? []
    return key === undefined ? undefined : { map, key, ...extra }
  }

  const theme = themeKey(name, themes)
  if (theme) {
    return { map: '$theme-colors', key: theme.theme, sub: theme.key }
  }

  if (name === 'radius-pill' || name.startsWith('breakpoint-')) {
    return
  }

  if (name === 'box-shadow') {
    return { map: '$shadows', key: null, whole: true }
  }

  return match(/^font-size-(.+)$/, '$font-sizes', { sub: 'font-size' }) ??
    match(/^line-height-(.+)$/, '$font-sizes', { sub: 'line-height' }) ??
    match(/^font-weight-(.+)$/, '$font-weights') ??
    match(/^bg-(.+)$/, '$theme-bgs') ??
    match(/^fg-(.+)$/, '$theme-fgs') ??
    (ROOT_BORDER_TOKENS.has(name) ? undefined : match(/^border-(.+)$/, '$theme-borders')) ??
    match(/^spacer-(\d+)$/, '$spacers', { numeric: true }) ??
    match(/^radius-(\d+)$/, '$radii', { numeric: true }) ??
    match(/^box-shadow-(.+)$/, '$shadows', { whole: true }) ??
    match(/^z-(.+)$/, '$zindex-levels', { whole: true, numeric: true }) ??
    (TYPE_TOKEN.test(name) ? { map: '$type-tokens', key: `--${name}` } : { map: '$root-tokens', key: `--${name}` })
}

// The order of the maps in the export, as in scss/_config.scss, _theme.scss and _root.scss.
const MAP_ORDER = ['$root-tokens', '$type-tokens', '$font-sizes', '$font-weights', '$theme-colors', '$theme-bgs', '$theme-fgs', '$theme-borders', '$spacers', '$radii', '$shadows', '$zindex-levels']

// A Sass map key: custom properties and numbers bare, `null` for the
// default shadow, and strings quoted (`"2xl"` would otherwise be a number,
// and `"1"` in `$theme-bgs` is a string).
const sassKey = (key, numeric) => {
  if (key === null) {
    return 'null'
  }

  return key.startsWith('--') || (numeric && /^-?\d+$/.test(key)) ? key : `"${key}"`
}

// A value with a comma outside parentheses (a font stack, a list of shadows)
// would split the map entry: interpolate it as one unquoted string, the way
// scss/_config.scss writes its shadows.
const sassValue = value => (splitTopLevel(value).length > 1 ? `#{"${value.replaceAll('"', '\'')}"}` : value)

// `@use "bootstrap/scss/bootstrap" with (…)`. `tokens` holds every root token
// of the base with its declared value, unprefixed, to complete the maps that
// a partial entry would empty: a `$theme-colors` or `$font-sizes` entry
// replaces the default one whole, and `$shadows` and `$zindex-levels` aren't
// merged with their defaults at all.
export function withBlock(edits, {
  tokens = {}, themes = [], base = 'working', layers = [], tokensOnly = true, dist = false
} = {}) {
  const maps = new Map()
  const notes = []
  const entry = (map, key, numeric) => {
    if (!maps.has(map)) {
      maps.set(map, { numeric, keys: new Map() })
    }

    const { keys } = maps.get(map)
    if (!keys.has(key)) {
      keys.set(key, { value: undefined, subs: new Map() })
    }

    return keys.get(key)
  }

  const all = { ...tokens, ...edits }
  for (const name of Object.keys(edits)) {
    const route = sassRoute(name, themes)
    if (!route) {
      if (name === 'radius-pill') {
        notes.push('`--radius-pill` has no Sass option (#176): keep it in tokens.css.')
      }

      continue
    }

    if (route.whole) {
      // Every token of the map, edited or not.
      const prefix = route.map === '$shadows' ? 'box-shadow' : 'z'
      for (const [other, value] of Object.entries(all)) {
        if (other === prefix || other.startsWith(`${prefix}-`)) {
          const key = other === prefix ? null : other.slice(prefix.length + 1)
          entry(route.map, key, route.numeric).value = value
        }
      }
    } else if (route.sub) {
      // The whole sub-map of a nested entry.
      const target = entry(route.map, route.key)
      const siblings = route.map === '$theme-colors' ?
        THEME_KEYS.map(sub => [sub, `${route.key}-${sub}`]) :
        [['font-size', `font-size-${route.key}`], ['line-height', `line-height-${route.key}`]]
      for (const [sub, token] of siblings) {
        if (all[token] !== undefined) {
          target.subs.set(sub, all[token])
        }
      }
    } else {
      entry(route.map, route.key, route.numeric).value = edits[name]
    }
  }

  if (diverges('spacers') && Object.keys(edits).some(name => /^spacer-\d/.test(name))) {
    notes.push(`\`$spacers\` also moves the spacing utilities and the gutters, which the live edit didn't (#${diverges('spacers').issue}).`)
  }

  if (diverges('radius') && Object.keys(edits).some(name => /^radius-\d/.test(name))) {
    notes.push(`\`$radii\` also moves the \`.rounded-*\` utilities, which the live edit didn't (#${diverges('radius').issue}).`)
  }

  if (diverges('spacer') && 'spacer' in edits) {
    notes.push(`\`--spacer\` is exported as it was edited live. \`$spacer\` would also rescale \`--spacer-1\` to \`--spacer-12\` (#${diverges('spacer').issue}).`)
  }

  if (!tokensOnly) {
    notes.push(`The ${base} config has its own \`with (…)\`: merge these maps into it.`)
  }

  if (layers.length > 0) {
    notes.push(`This block doesn't hold the tokens.css of ${layers.join(', ')}: keep loading ${layers.length === 1 ? 'it' : 'them'} after the compiled CSS.`)
  }

  if (dist) {
    notes.push('With the CSS from dist, only tokens.css applied live: this block needs the Sass build.')
  }

  const indent = depth => '  '.repeat(depth)
  const body = [...maps]
    .sort(([a], [b]) => MAP_ORDER.indexOf(a) - MAP_ORDER.indexOf(b))
    .map(([map, { numeric, keys }]) => {
      const lines = [...keys].map(([key, { value, subs }]) => (subs.size > 0 ?
        `${indent(2)}${sassKey(key)}: (\n${[...subs].map(([sub, subValue]) => `${indent(3)}"${sub}": ${sassValue(subValue)},`).join('\n')}\n${indent(2)}),` :
        `${indent(2)}${sassKey(key, numeric)}: ${sassValue(value)},`))
      return `${indent(1)}${map}: (\n${lines.join('\n')}\n${indent(1)}),`
    })

  return [
    `// ${header(base, layers)}`,
    ...notes.map(note => `// ${note}`),
    body.length > 0 ? `@use "bootstrap/scss/bootstrap" with (\n${body.join('\n')}\n);` : '@use "bootstrap/scss/bootstrap";',
    ''
  ].join('\n')
}
