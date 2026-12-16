// Compares two compiled stylesheets declaration by declaration: the custom
// properties (tokens) and the rules. Shared by scripts/diff-bootstrap.mjs,
// which compares two Bootstrap commits, and scripts/diff-config.mjs and the
// toolbar's "What it changes" list, which compare two configs.
import postcss from 'postcss'
import { DEFAULT_PREFIX } from '../../postcss.config.js'

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const collapse = value => value.replace(/\s+/g, ' ').trim()

// Sass writes `0.5rem` where tokens.css may say `.5rem`: compare both alike,
// the way Sass writes them.
const normalizeValue = value => collapse(value).replace(/(^|[^\w.])(-?)\.(\d)/g, (_, before, sign, digit) => `${before}${sign}0.${digit}`)

// `--x-radius` becomes `--radius`, in names and in `var(--x-…)`, so configs
// with another prefix (configs/prefix-x/, configs/prefix-none/) compare with
// `--bs-` ones. Bootstrap's own `--bd-` names, which the prefix skips, stay.
export function unprefix(text, prefix = DEFAULT_PREFIX) {
  return prefix ? text.replace(new RegExp(`(^|[^\\w-])--${escapeRegExp(prefix)}(?=[\\w-])`, 'g'), '$1--') : text
}

// Bootstrap declares its global tokens on `:root, :host`, and tokens.css
// overrides them on `:root`: both are the global scope.
const GLOBAL = new Set([':root', ':host'])
export const GLOBAL_SCOPE = ':root'
const scopeOf = selector => {
  const selectors = selector.split(',').map(part => part.trim())
  return selectors.every(part => GLOBAL.has(part)) ? GLOBAL_SCOPE : selectors.join(', ')
}

// Every declaration of the stylesheets, in order, with where it is: its
// at-rules (`@layer components > @media (width >= 576px)`), its selector, its
// property and its value. Pass Bootstrap first, then tokens.css: a later
// declaration of the same property in the same place replaces an earlier one,
// like the cascade. `prefix` is each stylesheet's custom property prefix.
export function declarations(sheets) {
  const map = new Map()
  for (const { css, prefix = DEFAULT_PREFIX } of sheets) {
    const root = typeof css === 'string' ? postcss.parse(css) : css
    root.walkDecls(decl => {
      const context = []
      let { parent } = decl
      while (parent && parent.type !== 'root') {
        if (parent.type === 'atrule') {
          context.unshift(collapse(`@${parent.name} ${parent.params}`))
        }

        parent = parent.parent
      }

      // A declaration straight in an at-rule, like `@font-face`, is keyed by it.
      const selector = decl.parent.type === 'rule' ? scopeOf(collapse(decl.parent.selector)) : ''
      const entry = {
        context: context.join(' > '),
        selector,
        prop: unprefix(decl.prop, prefix),
        value: normalizeValue(unprefix(decl.value, prefix)) + (decl.important ? ' !important' : '')
      }
      map.set(`${entry.context}|${entry.selector}|${entry.prop}`, entry)
    })
  }

  return map
}

// Added, removed and changed entries between two maps of the same shape,
// `key` → `value` or `key` → `{ value }`.
export function compareMaps(before, after) {
  const valueOf = entry => (typeof entry === 'object' ? entry.value : entry)
  return {
    added: [...after].filter(([key]) => !before.has(key)).map(([key, entry]) => ({ key, entry })),
    removed: [...before].filter(([key]) => !after.has(key)).map(([key, entry]) => ({ key, entry })),
    changed: [...after].filter(([key, entry]) => before.has(key) && valueOf(before.get(key)) !== valueOf(entry))
      .map(([key, entry]) => ({ key, before: before.get(key), entry }))
  }
}

// `--bs-name on <selector>` → value, for every `--bs-*` custom property, the
// way scripts/diff-bootstrap.mjs has always keyed them. Context-free: a token
// declared in two places keeps the last one.
export function bootstrapTokens(css) {
  const map = new Map()
  postcss.parse(css).walkDecls(/^--bs-/, decl => {
    const selector = decl.parent.type === 'rule' ? decl.parent.selector.replace(/\s+/g, ' ') : `@${decl.parent.name}`
    map.set(`${decl.prop} on ${selector}`, decl.value.replace(/\s+/g, ' '))
  })
  return map
}

const isToken = prop => prop.startsWith('--')
const place = ({ context, selector }) => ({ context, selector })
const compareText = (a = '', b = '') => a.localeCompare(b, 'en', { numeric: true })
const byPlace = (a, b) => compareText(a.context, b.context) ||
  (a.selector === b.selector ? compareText(a.name, b.name) : a.selector === GLOBAL_SCOPE ? -1 : b.selector === GLOBAL_SCOPE ? 1 : compareText(a.selector, b.selector))

// What `b` changes compared with `a`, two maps from declarations():
// - `tokens`: custom properties added, removed or changed, each with its
//   context, selector, name and value (`from` and `to` when changed), global
//   ones (on `:root`) first;
// - `rules`: the other declarations, grouped by context and selector: rules
//   only in `b` (added) or only in `a` (removed), with their declarations, and
//   rules in both whose declarations differ (changed).
export function diffDeclarations(a, b) {
  const tokens = compareMaps(filterMap(a, isToken), filterMap(b, isToken))
  const result = {
    tokens: {
      added: tokens.added.map(({ entry }) => ({ ...place(entry), name: entry.prop, value: entry.value })).sort(byPlace),
      removed: tokens.removed.map(({ entry }) => ({ ...place(entry), name: entry.prop, value: entry.value })).sort(byPlace),
      changed: tokens.changed.map(({ before, entry }) => ({
        ...place(entry), name: entry.prop, from: before.value, to: entry.value
      })).sort(byPlace)
    },
    rules: { added: [], removed: [], changed: [] }
  }

  const rulesA = groupRules(a)
  const rulesB = groupRules(b)
  for (const [key, rule] of rulesB) {
    const other = rulesA.get(key)
    if (!other) {
      result.rules.added.push(rule)
      continue
    }

    const { added, removed, changed } = compareMaps(new Map(Object.entries(other.declarations)), new Map(Object.entries(rule.declarations)))
    if (added.length + removed.length + changed.length > 0) {
      result.rules.changed.push({
        ...place(rule),
        added: Object.fromEntries(added.map(({ key: prop, entry }) => [prop, entry])),
        removed: Object.fromEntries(removed.map(({ key: prop, entry }) => [prop, entry])),
        changed: Object.fromEntries(changed.map(({ key: prop, before, entry }) => [prop, { from: before, to: entry }]))
      })
    }
  }

  result.rules.removed = [...rulesA].filter(([key]) => !rulesB.has(key)).map(([, rule]) => rule)
  for (const list of Object.values(result.rules)) {
    list.sort(byPlace)
  }

  return result
}

function filterMap(map, test) {
  return new Map([...map].filter(([, entry]) => test(entry.prop)))
}

// `context|selector` → `{ context, selector, declarations: { prop: value } }`,
// without custom properties. A rule repeated in the same place merges.
function groupRules(map) {
  const rules = new Map()
  for (const entry of map.values()) {
    if (isToken(entry.prop)) {
      continue
    }

    const key = `${entry.context}|${entry.selector}`
    if (!rules.has(key)) {
      rules.set(key, { ...place(entry), declarations: {} })
    }

    rules.get(key).declarations[entry.prop] = entry.value
  }

  return rules
}

// Counts for a summary line.
export const counts = ({ added, removed, changed }) => ({ added: added.length, removed: removed.length, changed: changed.length })
