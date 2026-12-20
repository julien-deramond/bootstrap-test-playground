// pages/tokens.html: every custom property of the loaded config, with where
// it's declared, what reads it, its default and its live value per color mode.
//
// Two sources, analyzed by the same scripts/lib/token-audit.mjs as
// `npm run audit-tokens`:
// - the loaded config, parsed from the page's `<link data-playground-styles>`
//   sheets, for the rows and the flags, and measured in probe elements for
//   the live values;
// - configs/default, compiled at build time (`virtual:playground-tokens`, see
//   vite.config.js), for the default value and the Sass `file:line`s.
//
// The results go on `window.playgroundTokens` for tests/smoke/tokens.spec.js.
import postcss from 'postcss'
import pageGroups, { tokens as tokenClasses } from 'virtual:playground-pages'
import defaultRows, { prefix as defaultPrefix } from 'virtual:playground-tokens'
import known from '/scripts/known-tokens.mjs'
import {
  analyze, familiesOf, matchesKnown, recordsOf, unprefixWith
} from '/scripts/lib/token-audit.mjs'
import { colorModes, tokenPrefix } from '/src/js/theme-colors.js'

const html = document.documentElement
const ISSUES = 'https://github.com/julien-deramond/bootstrap-test-playground/issues/'

const escapeHtml = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const code = text => `<code>${escapeHtml(text)}</code>`

// The default config, analyzed once.
const defaults = analyze(defaultRows.map(([prop, value, selector, where, definedWhere, layer, context]) => ({
  prop, value, selector, where, definedWhere: definedWhere || where, layer, context
})), unprefixWith(defaultPrefix))

// Selectors that set a token for everything inside them: probed on a plain
// element inside each color mode's container.
const ROOT_SELECTOR = /:root|:host|^html|^body|^\*|\[data-bs-theme|@property/

// Selector lists and complex selectors, split outside brackets, parentheses
// and strings.
function splitTop(selector, separators) {
  const parts = []
  let depth = 0
  let quote = ''
  let current = ''
  for (let index = 0; index < selector.length; index++) {
    const char = selector[index]
    if (quote) {
      quote = char === quote && selector[index - 1] !== '\\' ? '' : quote
    } else if (char === '"' || char === '\'') {
      quote = char
    } else if (char === '(' || char === '[') {
      depth++
    } else if (char === ')' || char === ']') {
      depth--
    } else if (depth === 0 && separators.test(char) && selector[index - 1] !== '\\') {
      parts.push(current)
      current = ''
      continue
    }

    current += char
  }

  return [...parts, current].map(part => part.trim()).filter(Boolean)
}

const unescape = text => text.replace(/\\([\da-f]{1,6})\s?/gi, (match, hex) => String.fromCodePoint(Number.parseInt(hex, 16))).replace(/\\(.)/g, '$1')

const COMPOUND_PART = /^(?:([a-z][\w-]*)|\.((?:\\[\da-f]{1,6}\s?|\\.|[\w-])+)|\[([^\]]+)\]|(::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?))/i
const ATTRIBUTE = /^\s*([\w-]+)\s*(?:[~|^$*]?=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*[is]?)?\s*$/i

// An element a compound selector matches (`.btn`, `kbd`, `[data-vc=calendar]`,
// `.btn:not(.active)`), or null for a contextual one (a combinator, a state,
// a pseudo-element). Checked with `matches()` once built.
function probeFor(complex) {
  if (splitTop(complex, /[\s>+~]/).length !== 1) {
    return null
  }

  let rest = complex
  let tag = 'div'
  const classes = []
  const attributes = []
  while (rest) {
    const match = rest.match(COMPOUND_PART)
    if (!match) {
      return null
    }

    const [whole, type, className, attribute, pseudo] = match
    if (type) {
      tag = type
    } else if (className) {
      classes.push(unescape(className))
    } else if (attribute) {
      const parts = attribute.match(ATTRIBUTE)
      if (!parts) {
        return null
      }

      attributes.push([parts[1], parts[2] ?? parts[3] ?? parts[4] ?? ''])
    } else if (pseudo && !/^:(not|where|is)\(/.test(pseudo)) {
      return null
    }

    rest = rest.slice(whole.length)
  }

  const element = document.createElement(tag)
  element.className = classes.join(' ')
  for (const [name, value] of attributes) {
    element.setAttribute(name, value)
  }

  return element
}

// Where a token is measured: on a plain element (root), on an element its
// first matchable declaring selector builds (component), or nowhere
// (contextual). `key` groups tokens that share a probe.
function probePlan(definitions) {
  if (definitions.some(({ selector }) => ROOT_SELECTOR.test(selector))) {
    return { kind: 'root', key: 'root' }
  }

  for (const { selector } of definitions) {
    for (const complex of splitTop(selector, /,/)) {
      const element = probeFor(complex)
      if (element) {
        return {
          kind: 'component', key: complex, complex, element
        }
      }
    }
  }

  return { kind: 'contextual' }
}

const isColor = value => value !== '' && !/^-?[\d.]/.test(value) && CSS.supports('color', value)

// The live value of every token in every mode. Each mode gets a hidden
// container with its `data-bs-theme`, which also sets `color-scheme`, so the
// page itself never flips. Color tokens are resolved through
// `background-color` on a clone of their probe: an unregistered custom
// property computes with `light-dark()` and `color-mix()` kept as written.
function measure(entries, modes, prefixed) {
  const values = new Map(entries.map(([token]) => [token, {}]))
  const host = document.createElement('div')
  host.hidden = true
  host.setAttribute('aria-hidden', 'true')
  const containers = modes.map(mode => {
    const container = document.createElement('div')
    container.dataset.bsTheme = mode
    if (mode === 'light' || mode === 'dark') {
      container.style.colorScheme = mode
    }

    host.append(container)
    return container
  })

  const jobs = []
  for (const [index, container] of containers.entries()) {
    const probes = new Map()
    for (const [token, { plan }] of entries) {
      if (plan.kind === 'contextual') {
        continue
      }

      let probe = probes.get(plan.key)
      if (!probe) {
        probe = plan.kind === 'root' ? document.createElement('div') : plan.element.cloneNode()
        container.append(probe)
        probes.set(plan.key, probe)
      }

      jobs.push({
        token, mode: modes[index], probe, plan
      })
    }
  }

  document.body.append(host)
  for (const job of jobs) {
    job.value = getComputedStyle(job.probe).getPropertyValue(prefixed(job.token)).trim()
    if (job.plan.kind === 'component' && !job.probe.matches(job.plan.complex)) {
      job.unmatched = true
    }

    if (isColor(job.value)) {
      job.swatch = job.probe.cloneNode()
      job.swatch.style.setProperty('background-color', `var(${prefixed(job.token)})`, 'important')
      job.probe.parentElement.append(job.swatch)
    }
  }

  for (const job of jobs) {
    const result = job.unmatched ? { unmatched: true } : { value: job.value }
    if (job.swatch && !job.unmatched) {
      result.color = getComputedStyle(job.swatch).backgroundColor
    }

    values.get(job.token)[job.mode] = result
  }

  host.remove()
  return values
}

// Every declaration of the page's config stylesheets as a token-audit record,
// with its cascade layer and conditional at-rules. Parsed from the text of
// each `<link data-playground-styles>` rather than walked in the CSSOM, which
// keeps the longhands of a shorthand written with `var()` but empties them
// once a longhand is overridden (`border-color: var(--x)` then
// `border-bottom-color`), losing the read. The text is cached by URL.
const sheets = new Map()
async function liveRecords() {
  const roots = await Promise.all([...document.querySelectorAll('link[data-playground-styles]')].map(link => {
    if (!sheets.has(link.href)) {
      sheets.set(link.href, fetch(link.href, { headers: { Accept: 'text/css' } })
        .then(response => (response.ok ? response.text() : ''))
        .catch(() => '')
        .then(text => postcss.parse(text)))
    }

    return sheets.get(link.href)
  }))
  return recordsOf(roots)
}

const HELPER_LAYERS = /^(helpers|utilities)$/

// global, helper (the `.theme-*` helpers and utilities) or component.
function scopeOf(definitions, reads) {
  const list = definitions.length ? definitions : reads
  if (list.some(({ selector }) => /:root|:host|^html|^body|^\*|\[data-bs-theme|@property/.test(selector))) {
    return 'global'
  }

  if (list.length && list.every(({ selector, layer }) => HELPER_LAYERS.test(layer ?? '') || /^\.theme-/.test(selector))) {
    return 'helper'
  }

  return 'component'
}

// The group a token is listed in: its class family for component tokens
// (`btn`), the start of its name for the others (`blue`).
function familyOf(token, scope, definitions, reads) {
  if (scope === 'component') {
    // The family most declarations name, the first one on a tie.
    const counts = new Map()
    for (const family of (definitions.length ? definitions : reads).flatMap(({ selector }) => [...new Set(familiesOf(selector))])) {
      counts.set(family, (counts.get(family) ?? 0) + 1)
    }

    const [best] = [...counts].sort((a, b) => b[1] - a[1])
    if (best) {
      return best[0]
    }
  }

  return token.slice(2).split('-')[0]
}

// The kitchen sink page and section that use a class declaring the token
// most, from the page index.
const kitchenSink = pageGroups.find(({ dir }) => dir === 'kitchen-sink')?.pages ?? []
function exampleOf(token) {
  const owners = tokenClasses[token.slice(2)]
  if (!owners) {
    return null
  }

  let best = null
  for (const page of kitchenSink) {
    for (const [name, count, section] of page.classes ?? []) {
      if (owners.includes(name) && (!best || count > best.count)) {
        best = {
          url: section ? `${page.url}#${section}` : page.url, title: page.title, count, owner: name
        }
      }
    }
  }

  return best
}

// The name a folder answers to in scripts/known-tokens.mjs: the working copy
// is src/styles/.
const knownNames = config => [config === 'working' ? 'styles' : config]

// The current state, rebuilt by compute().
let state = null

async function compute() {
  const prefs = window.playgroundPrefs?.effective() ?? { config: 'working', css: 'src' }
  const prefix = tokenPrefix()
  const unprefix = unprefixWith(prefix)
  const prefixed = token => `--${prefix}${token.slice(2)}`
  const live = analyze(await liveRecords(), unprefix)
  const modes = colorModes()
  // A dark mode that only follows the system can't be measured per mode.
  const declarations = [...live.defined.values()].flat()
  const mediaOnly = declarations.every(({ selector }) => !/\[data-bs-theme/.test(selector)) &&
    declarations.some(({ context }) => /prefers-color-scheme/.test(context ?? ''))
  const findingsByToken = new Map()
  for (const finding of live.findings) {
    findingsByToken.set(finding.token, [...(findingsByToken.get(finding.token) ?? []), finding])
  }

  const names = new Set([...live.defined.keys(), ...live.reads.keys()])
  const entries = [...names].sort((a, b) => a.localeCompare(b)).map(token => {
    const definitions = live.defined.get(token) ?? []
    const reads = live.reads.get(token) ?? []
    const scope = scopeOf(definitions, reads)
    const findings = findingsByToken.get(token) ?? []
    const flags = findings.map(finding => {
      const entry = known.find(item => matchesKnown(item, finding, knownNames(prefs.config)))
      return {
        kind: finding.kind === 'unused' ? 'unread' : finding.kind, issue: entry?.issue, reason: entry?.reason, known: Boolean(entry)
      }
    })
    const status = flags.find(({ kind }) => kind === 'undefined' || kind === 'hook')?.kind ?? (definitions.length && !reads.length ? 'unread' : 'read')
    return [token, {
      definitions,
      reads,
      scope,
      family: familyOf(token, scope, definitions, reads),
      status,
      flags,
      plan: definitions.length ? probePlan(definitions) : { kind: 'contextual' },
      example: exampleOf(token),
      inDefault: defaults.defined.has(token) || defaults.reads.has(token)
    }]
  })

  const values = measure(entries, modes, prefixed)
  const tokens = new Map(entries.map(([token, entry]) => [token, { ...entry, values: values.get(token) }]))
  const absent = [...defaults.defined.keys()].filter(token => !tokens.has(token)).sort()
  return {
    config: prefs.config, css: prefs.css, prefix, modes, mediaOnly, tokens, absent
  }
}

// The mode the page shows: `data-bs-theme` on <html>, or the system's.
const activeMode = () => html.dataset.bsTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

// Filters, read from and written to the URL.
const form = document.querySelector('#tokens-filters')
const FILTERS = ['q', 'scope', 'status', 'component']
const readFilters = () => {
  const params = new URLSearchParams(location.search)
  return Object.fromEntries(FILTERS.map(name => [name, params.get(name) ?? '']))
}

const writeFilters = filters => {
  const url = new URL(location.href)
  for (const name of FILTERS) {
    if (filters[name]) {
      url.searchParams.set(name, filters[name])
    } else {
      url.searchParams.delete(name)
    }
  }

  history.replaceState(history.state, '', url)
}

const matchesFilters = (token, entry, { q, scope, status, component }) => {
  if (scope && entry.scope !== scope) {
    return false
  }

  if (component && entry.family !== component) {
    return false
  }

  if (status === 'foreign' || status === 'new') {
    if (entry.flags.every(flag => !(status === 'new' ? !flag.known : flag.kind === 'foreign'))) {
      return false
    }
  } else if (status && entry.status !== status) {
    return false
  }

  if (q) {
    const needle = q.toLowerCase().replace(/^\.?-*(bs-)?/, '')
    const haystack = [token, ...entry.definitions.map(({ value }) => value)].join(' ').toLowerCase()
    return haystack.includes(needle)
  }

  return true
}

const SCOPES = [
  { id: 'global', label: 'Global tokens', note: 'Declared on <code>:root</code>, <code>:host</code> or a color mode, grouped by the start of their name.' },
  { id: 'component', label: 'Component tokens', note: 'Declared on component selectors, grouped by class family.' },
  { id: 'helper', label: 'Helper and utility tokens', note: 'Declared by the <code>.theme-*</code> helpers and in the <code>helpers</code> and <code>utilities</code> layers.' }
]

const FLAG_LABELS = {
  undefined: 'Undefined', hook: 'Hook', unread: 'Unread', foreign: 'Foreign'
}

const flagBadge = ({
  kind, issue, reason, known: isKnown
}) => {
  const theme = isKnown ? 'badge-subtle theme-secondary' : 'theme-danger'
  const note = issue ? ` <a href="${ISSUES}${issue}">#${issue}</a>` : (reason ? ` <small class="fg-2">${escapeHtml(reason).replace(/`([^`]+)`/g, '<code>$1</code>')}</small>` : ' <small><strong>new</strong></small>')
  return `<span class="d-block mb-1" data-flag="${kind}"><span class="badge ${theme}">${FLAG_LABELS[kind]}</span>${note}</span>`
}

// The Sass location of a declaration or a read, from the default config.
const whereIn = (map, token, selector, prop) => {
  const list = map.get(token) ?? []
  return (list.find(item => item.selector === selector && (prop === undefined || item.prop === prop)) ?? list.find(item => item.selector === selector))?.where ?? ''
}

const declarationItem = (token, {
  selector, layer, context, value
}, tag = 'li') => {
  const where = whereIn(defaults.defined, token, selector)
  return `<${tag}>${code(selector)}${context ? ` <small class="fg-2">${escapeHtml(context)}</small>` : ''} <small class="fg-2">${layer ? `layer ${escapeHtml(layer)}` : 'unlayered'}</small>${value ? `: ${code(value)}` : ''}${where ? ` <small class="fg-3">${escapeHtml(where)}</small>` : ''}</${tag}>`
}

const valueCell = (entry, mode) => {
  if (entry.plan.kind === 'contextual') {
    return entry.definitions.length ? `<small class="fg-2">contextual: declared value</small><br>${code(entry.definitions[0].value)}` : '<small class="fg-2">not defined</small>'
  }

  const result = entry.values?.[mode]
  if (!result || result.unmatched) {
    return '<small class="fg-2">probe not matched</small>'
  }

  if (result.color) {
    return `<span class="pg-swatch" style="background-color: ${escapeHtml(result.color)}" aria-hidden="true"></span>${code(result.color)}`
  }

  return result.value ? `${code(result.value)}<br><small class="fg-2">computed value</small>` : '<small class="fg-2">unset</small>'
}

function rowHtml(token, entry, modes, active) {
  const id = token.slice(2)
  const [first, ...more] = entry.definitions
  const declared = first ?
    (more.length ?
      `<details><summary>${code(first.selector)} +${more.length} more</summary><ul>${entry.definitions.map(definition => declarationItem(token, definition)).join('')}</ul></details>` :
      declarationItem(token, first, 'div')) :
    '<small class="fg-2">never defined</small>'
  const layers = [...new Set(entry.definitions.map(({ layer }) => layer || 'unlayered'))]
  // The first declaration with a value: a registered property's `@property`
  // rule comes first and has none.
  const declaredDefaults = defaults.defined.get(token) ?? []
  const fallback = declaredDefaults.find(({ value }) => value) ?? declaredDefaults[0]
  const defaultValue = fallback ? code(fallback.value || fallback.selector) : (entry.inDefault ? '<small class="fg-2">never defined</small>' : '<small class="fg-2">not in default</small>')
  const readers = [...new Map(entry.reads.map(read => [`${read.selector}|${read.prop}`, read])).values()]
  const consumers = readers.length ?
    `<details><summary>${readers.length} ${readers.length === 1 ? 'reader' : 'readers'}</summary><ul>${readers.map(({
      selector, prop, fallback: withFallback
    }) => {
      const where = whereIn(defaults.reads, token, selector, prop)
      return `<li>${code(selector)}${prop ? ` <small class="fg-2">${escapeHtml(prop)}</small>` : ''}${withFallback ? ' <small class="fg-2">with a fallback</small>' : ''}${where ? ` <small class="fg-3">${escapeHtml(where)}</small>` : ''}</li>`
    }).join('')}</ul></details>` :
    '<small class="fg-2">none</small>'
  const example = entry.example ? `<a href="${escapeHtml(entry.example.url)}">${escapeHtml(entry.example.title)}</a>` : ''
  return `<tr id="${escapeHtml(id)}" data-token="${escapeHtml(token)}">
    <th scope="row">${code(token)}</th>
    <td>${entry.scope === 'helper' ? 'helper or utility' : entry.scope}</td>
    <td>${declared}</td>
    <td>${layers.map(layer => escapeHtml(layer)).join(', ')}</td>
    <td>${defaultValue}</td>
    <td>${consumers}</td>
    ${modes.map(mode => `<td data-mode="${escapeHtml(mode)}"${mode === active ? ' class="pg-active"' : ''}>${valueCell(entry, mode)}</td>`).join('')}
    <td>${entry.flags.map(flagBadge).join('')}</td>
    <td>${example}</td>
  </tr>`
}

// Column widths in rem, the same in every group so the tables line up.
const WIDTHS = {
  token: 17, scope: 7, declared: 17, layer: 7, default: 13, consumers: 8, mode: 13, flags: 14, example: 10
}

const columns = modes => [
  WIDTHS.token, WIDTHS.scope, WIDTHS.declared, WIDTHS.layer, WIDTHS.default, WIDTHS.consumers, ...modes.map(() => WIDTHS.mode), WIDTHS.flags, WIDTHS.example
]

const tableHtml = (rows, modes, active, label) => `<div class="table-responsive" tabindex="0" role="region" aria-label="${escapeHtml(label)}">
  <table class="table table-sm pg-tokens mb-0" style="inline-size: ${columns(modes).reduce((sum, width) => sum + width, 0)}rem">
    <colgroup>${columns(modes).map(width => `<col style="inline-size: ${width}rem">`).join('')}</colgroup>
    <thead><tr>
      <th scope="col">Token</th><th scope="col">Scope</th><th scope="col">Declared on</th><th scope="col">Layer</th>
      <th scope="col">Default</th><th scope="col">Consumers</th>
      ${modes.map(mode => `<th scope="col" data-mode="${escapeHtml(mode)}"${mode === active ? ' class="pg-active"' : ''}>${escapeHtml(mode)}${mode === active ? ' <small>(in effect)</small>' : ''}</th>`).join('')}
      <th scope="col">Flags</th><th scope="col">Example</th>
    </tr></thead>
    <tbody>${rows.map(([token, entry]) => rowHtml(token, entry, modes, active)).join('')}</tbody>
  </table>
</div>`

const groupsHost = document.querySelector('#tokens-groups')

// Lists the groups that have matching tokens, each as a collapsed
// <details>. Its table renders when it opens. A filter other than the scope
// opens every group it leaves.
function render() {
  const filters = readFilters()
  const { tokens, modes } = state
  const active = activeMode()
  const open = new Set([...groupsHost.querySelectorAll('details[open][data-group]')].map(details => details.dataset.group))
  const expand = Boolean(filters.q || filters.status || filters.component)
  const matching = [...tokens].filter(([token, entry]) => matchesFilters(token, entry, filters))

  groupsHost.replaceChildren()
  for (const scope of SCOPES) {
    const inScope = matching.filter(([, entry]) => entry.scope === scope.id)
    if (!inScope.length) {
      continue
    }

    const section = document.createElement('section')
    section.className = 'mb-4'
    section.setAttribute('aria-labelledby', `tokens-${scope.id}-title`)
    section.innerHTML = `<h2 class="h4" id="tokens-${scope.id}-title">${scope.label} (${inScope.length})</h2><p class="fg-2" data-playground-chrome>${scope.note}</p>`
    const families = [...new Set(inScope.map(([, entry]) => entry.family))].sort()
    for (const family of families) {
      const rows = inScope.filter(([, entry]) => entry.family === family)
      const flagged = rows.filter(([, entry]) => entry.flags.length).length
      const details = document.createElement('details')
      details.className = 'mb-2'
      details.dataset.group = `${scope.id}:${family}`
      details.innerHTML = `<summary>${code(family)} <span class="fg-2">${rows.length} ${rows.length === 1 ? 'token' : 'tokens'}${flagged ? `, ${flagged} flagged` : ''}</span></summary>`
      const fill = () => {
        if (!details.dataset.filled) {
          details.dataset.filled = 'true'
          details.insertAdjacentHTML('beforeend', tableHtml(rows, modes, active, `${scope.label}: ${family}`))
        }
      }

      details.addEventListener('toggle', () => details.open && fill())
      if (expand || open.has(details.dataset.group)) {
        details.open = true
        fill()
      }

      section.append(details)
    }

    groupsHost.append(section)
  }

  const flagged = matching.filter(([, entry]) => entry.flags.length).length
  const unknown = matching.filter(([, entry]) => entry.flags.some(flag => !flag.known)).length
  document.querySelector('#tokens-summary').innerHTML = [
    `${matching.length === tokens.size ? `${tokens.size} tokens` : `${matching.length} of ${tokens.size} tokens`} in ${code(state.config === 'working' ? 'src/styles' : state.config)}${state.css === 'dist' ? ' (CSS from dist)' : ''}, prefix ${code(`--${state.prefix}`)}`,
    `${flagged} flagged${unknown ? `, <strong>${unknown} not in known-tokens</strong>` : ''}`
  ].join(' · ')

  document.querySelector('#tokens-modes').innerHTML = state.mediaOnly ?
    'This config&rsquo;s dark mode only follows <code>prefers-color-scheme</code>: it can&rsquo;t be measured per mode, so the columns show the system&rsquo;s mode.' :
    `Live values in ${modes.map(mode => code(mode)).join(', ')}, measured inside each mode&rsquo;s <code>data-bs-theme</code>; ${code(active)} is in effect.`

  const absent = document.querySelector('#tokens-absent-section')
  absent.hidden = state.absent.length === 0
  document.querySelector('#tokens-absent').innerHTML = state.absent.map(token => code(token)).join(', ')
}

// Brings the row of the URL's hash into view, opening its group.
function showHash() {
  const id = decodeURIComponent(location.hash.slice(1))
  const entry = id && state?.tokens.get(`--${id}`)
  if (!entry) {
    return
  }

  const details = groupsHost.querySelector(`details[data-group="${CSS.escape(`${entry.scope}:${entry.family}`)}"]`)
  if (details && !details.open) {
    details.open = true
    details.dispatchEvent(new Event('toggle'))
  }

  const row = document.getElementById(id)
  if (row) {
    for (const previous of groupsHost.querySelectorAll('.pg-target')) {
      previous.classList.remove('pg-target')
    }

    row.classList.add('pg-target')
    row.scrollIntoView({ block: 'center' })
  }
}

// The component filter's options follow the config's families.
function fillComponents() {
  const select = document.querySelector('#tokens-component')
  const current = readFilters().component
  const families = [...new Set([...state.tokens.values()].filter(({ scope }) => scope === 'component').map(({ family }) => family))].sort()
  select.replaceChildren(new Option('All', ''), ...families.map(family => new Option(family, family, false, family === current)))
}

function syncForm() {
  const filters = readFilters()
  for (const name of FILTERS) {
    form.elements[name].value = filters[name]
  }
}

// What the smoke test reads.
function publish() {
  window.playgroundTokens = {
    config: state.config,
    css: state.css,
    prefix: state.prefix,
    modes: state.modes,
    active: activeMode(),
    mediaOnly: state.mediaOnly,
    absent: state.absent,
    generation: (window.playgroundTokens?.generation ?? 0) + 1,
    tokens: Object.fromEntries([...state.tokens].map(([token, entry]) => [token, {
      scope: entry.scope,
      family: entry.family,
      status: entry.status,
      flags: entry.flags,
      probe: entry.plan.kind,
      declarations: entry.definitions.map(({
        selector, layer, context, value
      }) => ({
        selector, layer, context, value
      })),
      readers: entry.reads.length,
      values: entry.values,
      example: entry.example?.url ?? null
    }]))
  }
}

// A config switched again while measuring wins over the measure under way.
let runs = 0
async function run() {
  const id = ++runs
  const next = await compute()
  if (id !== runs) {
    return
  }

  state = next
  fillComponents()
  syncForm()
  render()
  publish()
}

form.addEventListener('input', () => {
  writeFilters(Object.fromEntries(FILTERS.map(name => [name, form.elements[name].value.trim()])))
  render()
})
form.addEventListener('submit', event => event.preventDefault())
form.addEventListener('reset', () => {
  setTimeout(() => {
    writeFilters({})
    render()
  })
})
window.addEventListener('hashchange', showHash)

// The toolbar swaps the config's links in place, and removes the old ones
// once the new ones have loaded (src/js/configs.js): measure again then.
let pending
const recompute = () => {
  clearTimeout(pending)
  pending = setTimeout(run, 30)
}

new MutationObserver(records => {
  if (records.some(record => [...record.removedNodes].some(node => node.matches?.('link[data-playground-styles]')))) {
    recompute()
  }
}).observe(document.head, { childList: true })

// The mode in effect only moves the highlight.
const highlight = () => {
  if (state) {
    render()
    publish()
  }
}

new MutationObserver(highlight).observe(html, { attributes: true, attributeFilter: ['data-bs-theme'] })
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', highlight)

// Bootstrap's styles are in once `load` fires, and a config picked with
// ?config= once `#playground-config-pending` is gone. Timers rather than
// requestAnimationFrame, which stops in hidden tabs.
const start = () => {
  if (document.readyState !== 'complete' || document.querySelector('#playground-config-pending')) {
    setTimeout(start, 50)
    return
  }

  run().then(() => {
    showHash()
    // Tests and screenshots wait for this to go.
    delete html.dataset.playgroundBusy
  })
}

start()
