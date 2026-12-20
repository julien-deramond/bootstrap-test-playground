// The analysis behind scripts/audit-tokens.mjs and pages/tokens.html: which
// custom properties a stylesheet defines and reads, and the four kinds of
// findings. It works on plain records, collected from PostCSS roots by
// recordsOf(): in Node by scripts/lib/token-sources.mjs, from the compiled
// Sass with source maps, and in the browser by pages/tokens.js, from the text
// of the stylesheets the page loaded. No Node or DOM API here, and no import:
// the callers bring PostCSS.
//
// A record is one declaration: `{ prop, value, selector, where, definedWhere }`.
// `prop` starting with `--` defines a token; every `var(--…)` in `value` reads
// one. `selector` is the rule's selector, `@property` for a registered
// property, or the at-rule a declaration sits in directly. `where` is the
// source location of the declaration and `definedWhere` the one to show for
// the token it defines, when they differ (token maps written out by a mixin).
// Any other field (`layer`, `context`…) is kept on the definitions and reads.

export const KINDS = {
  undefined: 'Read without a fallback, never defined',
  hook: 'Read with a fallback, never defined',
  unused: 'Defined, never read',
  foreign: 'Defined on a component, read on an unrelated selector'
}

// Selectors that make a token global: `:root`, `:host`, color modes and theme
// helpers, which exist to set tokens for whatever sits inside them.
export const GLOBAL_SELECTOR = /:root|:host|\[data-bs-theme|\.theme-|^html|^body|^\*|@property/

// Class families: `.accordion-sm` and `.accordion-header` are both `accordion`,
// `.md\:table-stacked` and `.\32 xl\:table-stacked` are `table`.
export const familiesOf = selector => [...selector.replace(/\\[\da-f]{1,6} ?/gi, '0').replace(/\\:/g, '|').matchAll(/\.([\w|-]+)/g)]
  .map(match => match[1].replace(/^.*\|/, '').split('-')[0])

// Strips a config's custom property prefix (`bs-`, `x-` for configs/prefix-x/,
// none for configs/prefix-none/), so tokens are named like in the Sass source.
export const unprefixWith = prefix => name => (prefix && name.startsWith(`--${prefix}`) ? `--${name.slice(prefix.length + 2)}` : name)

// The tokens a value reads. `var(--a, var(--b))`: --a has a fallback, --b doesn't.
export const readsIn = value => [...value.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)].map(([, name, comma]) => ({ name, fallback: Boolean(comma) }))

// The selector a declaration applies to, or the at-rule it sits in.
const selectorOf = node => (node.parent?.type === 'rule' ? node.parent.selector.replace(/\s+/g, ' ') : (node.parent?.type === 'atrule' ? `@${node.parent.name} ${node.parent.params}` : ''))

// The cascade layer a node sits in (`components`, or `a.b` when nested), and
// the conditional at-rules around it (`@media (min-width: 768px)`).
function placeOf(node) {
  const layers = []
  const context = []
  for (let parent = node.parent?.parent; parent && parent.type !== 'root'; parent = parent.parent) {
    if (parent.type !== 'atrule') {
      continue
    }

    if (parent.name === 'layer') {
      layers.unshift(parent.params.trim())
    } else if (['media', 'supports', 'container', 'scope', 'starting-style'].includes(parent.name)) {
      context.unshift(`@${parent.name} ${parent.params}`.trim())
    }
  }

  return { layer: layers.join('.'), context: context.join(' ') }
}

// One record per declaration of PostCSS `roots` that defines or reads a
// token, `@property` rules first in each root. `where(node)` gives a node's
// source location, `definedWhere(decl)` the one to show for the token a
// declaration defines.
export function recordsOf(roots, { where = () => '', definedWhere = where } = {}) {
  const found = []
  for (const css of roots) {
    css.walkAtRules('property', rule => found.push({
      prop: rule.params.trim(), value: '', selector: '@property', where: where(rule), ...placeOf({ parent: rule })
    }))
    css.walkDecls(decl => {
      const defines = decl.prop.startsWith('--')
      if (!defines && !decl.value.includes('var(')) {
        return
      }

      found.push({
        prop: decl.prop,
        value: decl.value,
        selector: selectorOf(decl),
        where: where(decl),
        ...(defines ? { definedWhere: definedWhere(decl) } : {}),
        ...placeOf(decl)
      })
    })
  }

  return found
}

// `{ findings, defined, reads }`: findings sorted by token, and two maps from
// each token (unprefixed) to its definitions and its reads, in record order.
export function analyze(records, unprefix = name => name) {
  const defined = new Map()
  const reads = new Map()
  const add = (map, name, entry) => map.set(name, [...(map.get(name) ?? []), entry])

  for (const { prop, value = '', selector, where = '', definedWhere = where, ...extra } of records) {
    if (prop.startsWith('--')) {
      add(defined, unprefix(prop), {
        selector, where: definedWhere, value, ...extra
      })
    }

    for (const { name, fallback } of readsIn(value)) {
      add(reads, unprefix(name), {
        fallback, selector, where, prop, ...extra
      })
    }
  }

  const findings = []
  for (const [token, list] of reads) {
    if (!defined.has(token)) {
      const kind = list.some(read => !read.fallback) ? 'undefined' : 'hook'
      findings.push({ kind, token, places: list.filter(read => kind === 'hook' || !read.fallback) })
    }
  }

  for (const [token, list] of defined) {
    if (!reads.has(token)) {
      findings.push({ kind: 'unused', token, places: list })
      continue
    }

    if (list.some(definition => GLOBAL_SELECTOR.test(definition.selector))) {
      continue
    }

    const families = new Set(list.flatMap(definition => familiesOf(definition.selector)))
    const foreign = reads.get(token).filter(read => {
      const readFamilies = familiesOf(read.selector)
      return readFamilies.length && readFamilies.every(family => !families.has(family))
    })
    if (foreign.length) {
      findings.push({
        kind: 'foreign', token, places: foreign, definedOn: [...new Set(list.map(definition => definition.selector))]
      })
    }
  }

  return { findings: findings.sort((a, b) => a.token.localeCompare(b.token)), defined, reads }
}

// Whether an entry of scripts/known-tokens.mjs covers a finding in a folder
// that answers to `names` (its own name, and the config it was copied from).
// `configs` limits an entry to some folders.
export const matchesKnown = (entry, finding, names) => entry.kind === finding.kind &&
  (!entry.configs || entry.configs.some(name => names.includes(name))) &&
  (entry.tokens?.includes(finding.token) || entry.pattern?.test(finding.token))
