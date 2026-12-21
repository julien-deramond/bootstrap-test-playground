// Token inspector: click an element to see which custom properties style it,
// where each one is declared and what it resolves to. The toolbar's "Inspect
// tokens" (Alt+Shift+I, Option+Shift+I on macOS) turns the mode on: hovering
// outlines an element, clicking it (or Enter on the focused one) opens the
// panel, Escape leaves the mode.
//
// For each property of the element that reads a token, like `padding:
// var(--bs-btn-padding-y) var(--bs-btn-padding-x)`, the panel shows the used
// value and every token's chain end to end: `--bs-btn-padding-x` declared on
// `.btn-sm` in `@layer components`, then `--bs-btn-input-sm-padding-x` on
// `:root`, unlayered, then its value. getComputedStyle() only gives the end of
// a chain, so each link comes from the declared text of the rule that wins the
// cascade (src/js/tokens/rules.js), looked up on the element, then on its
// ancestors for an inherited token, and each value from getComputedStyle() on
// the element that declares it. When the declared value of a link, its var()s
// replaced, doesn't match what the browser computed, the link is flagged: the
// inspector's cascade picked the wrong winner, or a registered property
// changed it.
//
// Rules that only apply in a state (:hover, :focus-visible, :active) or to a
// pseudo-element (::before) don't match a clicked element: they're matched
// with those parts removed and listed in their own groups. The tokens set on
// the element itself, and the `.theme-*` class in effect (the nearest
// ancestor-or-self, or none), come last. Each token links to its row on the
// token reference (pages/tokens.html), and has "Copy as CSS", which copies a
// rule for the selector that declares it, with its current value. A root
// token, the kind the token editor edits, also has "Edit", which leaves the
// inspector and opens the editor on it (src/js/token-editor.js). So does a
// component token, in a state group too: the editor's Component tab opens on
// the whole rule that declares it, with the part of its selector list that
// matched the element as a narrower target.
//
// Nothing assumes the `--bs-` prefix: configs/prefix-x and prefix-none work
// the same, and the panel names the prefix it finds. The rules are read again
// on each inspection, and when a stylesheet loads while the panel is open, so
// it follows a config switch or `?css=dist` without a reload.
//
// The outline and the panel live in the top layer, in a shadow root. The
// outline ignores the pointer and is hidden from assistive technologies; the
// panel is a non-modal dialog.

import {
  cascadeCompare, compare, matches, readRules, specificity, stripStates, substitute, varReferences
} from './tokens/rules.js'
import { PLAYGROUND_HOSTS } from './tab-order.js'
import { hasTokenEditor, openTokenEditor } from './token-editor.js'
import { isPalette } from './token-edits.js'

const HOST_ID = 'playground-token-inspector'
// The playground's own UI, never inspected.
const SKIPPED_HOSTS = PLAYGROUND_HOSTS
const MAX_DEPTH = 12
const CSS_WIDE = /^(?:inherit|initial|unset|revert|revert-layer)$/i

const styles = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  [popover] { margin: 0; padding: 0; overflow: visible; background: transparent; border: 0; }
  .outline {
    position: fixed;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    max-inline-size: none;
    max-block-size: none;
    pointer-events: none;
  }
  .box {
    position: absolute;
    display: none;
    background: rgb(122 167 255 / .18);
    outline: 2px solid #7aa7ff;
    outline-offset: -1px;
  }
  .box.selected { background: transparent; outline-style: dashed; outline-color: #f5a524; }
  .label {
    position: absolute;
    inset-block-end: 100%;
    inset-inline-start: -2px;
    padding: 1px 6px;
    font: 600 11px/18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    color: #111;
    white-space: nowrap;
    background: #7aa7ff;
    border-radius: 3px 3px 0 0;
  }
  .panel {
    position: fixed;
    inset-block: 12px auto;
    inset-inline: auto 12px;
    inline-size: min(440px, calc(100vw - 24px));
    max-block-size: calc(100vh - 80px);
    overflow: auto;
    font: 12px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #e6e6e6;
    text-align: start;
    background: rgb(24 24 27);
    border: 1px solid rgb(255 255 255 / .18);
    border-radius: 10px;
    box-shadow: 0 10px 40px rgb(0 0 0 / .35);
  }
  .panel.start { inset-inline: 12px auto; }
  header {
    position: sticky;
    inset-block-start: 0;
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 10px 12px;
    background: rgb(24 24 27);
    border-block-end: 1px solid rgb(255 255 255 / .12);
  }
  header > div { flex: 1; min-inline-size: 0; }
  h2 { margin: 0; font: 600 13px/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
  h2:focus { outline: none; }
  h2:focus-visible { outline: 2px solid #7aa7ff; outline-offset: 2px; }
  h3 { margin: 14px 0 6px; font-size: 11px; font-weight: 600; color: #a1a1aa; text-transform: uppercase; letter-spacing: .04em; }
  .meta { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 4px 0 0; color: #a1a1aa; }
  .meta strong { color: #e6e6e6; font-weight: 600; }
  .body { padding: 0 12px 12px; }
  code, .mono { font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
  .classes { display: flex; flex-wrap: wrap; gap: 4px; padding: 0; margin: 6px 0 0; list-style: none; }
  .classes li { padding: 0 6px; background: rgb(255 255 255 / .08); border-radius: 4px; }
  button { font: inherit; color: inherit; cursor: pointer; background: transparent; border: 0; }
  button:focus-visible { outline: 2px solid #7aa7ff; outline-offset: 1px; }
  .close { display: inline-grid; place-items: center; inline-size: 26px; block-size: 26px; border-radius: 999px; }
  .close:hover { background: rgb(255 255 255 / .1); }
  .property { padding: 8px 0; border-block-start: 1px solid rgb(255 255 255 / .08); }
  .property:first-of-type { border-block-start: 0; }
  .declared { color: #a1a1aa; }
  .used { display: flex; gap: 6px; align-items: center; margin-block-start: 2px; }
  .swatch { flex: none; inline-size: 12px; block-size: 12px; border: 1px solid rgb(255 255 255 / .4); border-radius: 3px; }
  ol { padding: 0; margin: 4px 0 0; list-style: none; }
  ol ol { padding-inline-start: 14px; border-inline-start: 1px solid rgb(255 255 255 / .12); }
  .step { padding: 3px 0; }
  .step-head { display: flex; flex-wrap: wrap; gap: 2px 8px; align-items: baseline; }
  .name { font-weight: 600; color: #93c5fd; }
  .reference { color: inherit; text-decoration: underline; text-decoration-color: rgb(147 197 253 / .5); text-underline-offset: 2px; }
  .reference:hover { text-decoration-color: currentcolor; }
  .reference:focus-visible { outline: 2px solid #7aa7ff; outline-offset: 1px; border-radius: 2px; }
  .where { color: #a1a1aa; }
  .value { color: #fde68a; }
  .flag { color: #fca5a5; }
  .copy { padding: 0 6px; margin-inline-start: auto; font-size: 11px; border: 1px solid rgb(255 255 255 / .25); border-radius: 4px; }
  .copy:hover, .edit:hover { background: rgb(255 255 255 / .1); }
  .edit { padding: 0 6px; font-size: 11px; border: 1px solid rgb(255 255 255 / .25); border-radius: 4px; }
  details { margin-block-start: 10px; }
  summary { font-weight: 600; cursor: pointer; }
  summary:focus-visible { outline: 2px solid #7aa7ff; outline-offset: 1px; }
  .note { margin: 6px 0 0; color: #a1a1aa; }
  .empty { margin: 6px 0 0; color: #a1a1aa; }
  @media (prefers-reduced-motion: no-preference) {
    .box { transition: all .08s ease-out; }
  }
`

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

const isSkipped = element => {
  const root = element.getRootNode()
  const host = root instanceof ShadowRoot ? root.host : element
  return SKIPPED_HOSTS.includes(host.id) || Boolean(element.closest?.(SKIPPED_HOSTS.map(id => `#${id}`).join(', ')))
}

// The element or its parent, through shadow roots.
const parentOf = element => element.parentElement ?? (element.getRootNode() instanceof ShadowRoot ? element.getRootNode().host : null)

const describeElement = element => {
  const classes = [...element.classList].map(name => `.${name}`).join('')
  return `${element.localName}${element.id ? `#${element.id}` : ''}${classes}`
}

const normalize = value => String(value).replace(/\s+/g, '').toLowerCase()

// The custom property prefix in use, read from the tokens declared on :root:
// `bs-` by default, `x-` with configs/prefix-x, '' with prefix-none.
export function readPrefix(rules) {
  for (const rule of rules) {
    if (!rule.parts.includes(':root')) {
      continue
    }

    for (const { name } of rule.declarations) {
      const match = name.match(/^--(.*?)(?:fg-body|bg-body|body-bg|body-color)$/)
      if (match) {
        return match[1]
      }
    }
  }

  return null
}

const layerName = layer => (layer === null ? 'unlayered' : `@layer ${layer}`)

// The inspection of one element, as plain data the panel renders.
export function inspect(element, doc = document) {
  const { rules, layers, skipped } = readRules(doc)
  const layerRank = layer => (layer === null ? Number.POSITIVE_INFINITY : layers.indexOf(layer))
  const active = rule => rule.conditions.every(condition => condition.active !== false)
  // A selector with a state or a pseudo-element only counts in its own group,
  // even when the element is hovered or focused right now.
  const stateless = new WeakMap()
  const atRest = rule => {
    if (!stateless.has(rule)) {
      stateless.set(rule, rule.parts.filter(part => stripStates(part).states.length === 0))
    }

    return stateless.get(rule)
  }

  // Which complex selectors of a rule match an element, cached per element.
  const matchCache = new WeakMap()
  const matching = (target, rule) => {
    let cache = matchCache.get(target)
    if (!cache) {
      cache = new Map()
      matchCache.set(target, cache)
    }

    if (!cache.has(rule)) {
      cache.set(rule, active(rule) ? atRest(rule).filter(part => matches(target, part)) : [])
    }

    return cache.get(rule)
  }

  // Declarations by property name, for the cascade.
  const byName = new Map()
  for (const rule of rules) {
    for (const declaration of rule.declarations) {
      const list = byName.get(declaration.name) ?? []
      list.push({ rule, declaration })
      byName.set(declaration.name, list)
    }
  }

  const inlineCandidate = (target, name) => {
    const value = target.style?.getPropertyValue(name)
    if (!value) {
      return null
    }

    return {
      inline: true,
      important: target.style.getPropertyPriority(name) === 'important',
      layerRank: Number.POSITIVE_INFINITY,
      specificity: [1, 0, 0],
      order: Number.POSITIVE_INFINITY,
      value: value.trim(),
      selector: 'style attribute',
      layer: null,
      conditions: [],
      sheet: 'inline'
    }
  }

  // The declaration of `name` that wins on `target`, or null.
  const winner = (target, name) => {
    const candidates = []
    for (const { rule, declaration } of byName.get(name) ?? []) {
      const parts = matching(target, rule)
      if (parts.length === 0) {
        continue
      }

      const best = parts.map(specificity).reduce((x, y) => (compare(x, y) >= 0 ? x : y))
      candidates.push({
        inline: false,
        important: declaration.important,
        layerRank: layerRank(rule.layer),
        specificity: best,
        order: rule.order,
        value: declaration.value,
        selector: parts.join(', '),
        rule: rule.selector,
        layer: rule.layer,
        conditions: rule.conditions.filter(condition => condition.type !== 'media' || condition.text),
        sheet: rule.sheet
      })
    }

    const inline = inlineCandidate(target, name)
    if (inline) {
      candidates.push(inline)
    }

    return candidates.sort(cascadeCompare).at(-1) ?? null
  }

  // A token's chain, from `target` (where it's read) to its end.
  const resolve = (target, name, seen = new Set(), depth = 0) => {
    let declaring = target
    let declaration = null
    while (declaring) {
      declaration = winner(declaring, name)
      if (declaration) {
        break
      }

      declaring = parentOf(declaring)
    }

    const computed = getComputedStyle(declaring ?? target).getPropertyValue(name).trim()
    if (!declaration) {
      return { name, missing: true, computed }
    }

    const cycle = seen.has(name) || depth > MAX_DEPTH
    const nextSeen = new Set([...seen, name])
    const references = cycle ? [] : varReferences(declaration.value).map(reference => ({
      ...reference,
      node: resolve(declaring, reference.name, nextSeen, depth + 1)
    }))
    const lookup = new Map(references.map(({ name: referenced, node }) => [referenced, node.missing ? null : node.computed]))
    // A CSS-wide keyword (`inherit`, `initial`…) takes its value elsewhere.
    const expected = CSS_WIDE.test(declaration.value) ? null : substitute(declaration.value, referenced => lookup.get(referenced) ?? null)
    const differs = expected !== null && normalize(expected) !== normalize(computed)
    // Hovered or focused right now, a state rule can be the one that wins.
    const live = differs ? (byName.get(name) ?? []).flatMap(({ rule }) => (active(rule) ? rule.parts : []))
      .map(part => ({ part, states: stripStates(part).states }))
      .find(({ part, states }) => states.length > 0 && states.every(state => !state.startsWith('::')) && matches(declaring, part)) : undefined
    return {
      name,
      value: declaration.value,
      computed,
      selector: declaration.selector,
      rule: declaration.rule ?? null,
      layer: declaration.layer,
      conditions: declaration.conditions,
      sheet: declaration.sheet,
      important: declaration.important,
      inherited: declaring !== target,
      on: declaring === document.documentElement ? ':root' : describeElement(declaring),
      from: declaring === target || declaring === document.documentElement ? null : describeElement(declaring),
      references,
      cycle,
      mismatch: differs && !live,
      live: live ? live.states.join(', ') : null
    }
  }

  // The element's own declarations, in the cascade, and in its states.
  const properties = new Map()
  const tokensSet = new Map()
  const states = new Map()
  for (const rule of rules) {
    if (!active(rule)) {
      continue
    }

    const parts = matching(element, rule)
    if (parts.length > 0) {
      for (const { name, value } of rule.declarations) {
        if (name.startsWith('--')) {
          tokensSet.set(name, true)
        } else if (/var\(/i.test(value)) {
          properties.set(name, true)
        }
      }

      continue
    }

    // State and pseudo-element rules, matched without those parts.
    for (const part of rule.parts) {
      const stripped = stripStates(part)
      if (stripped.states.length === 0 || !matches(element, stripped.selector)) {
        continue
      }

      const key = stripped.states.join(' ')
      const group = states.get(key) ?? []
      for (const { name, value, important } of rule.declarations) {
        if (!name.startsWith('--') && !/var\(/i.test(value)) {
          continue
        }

        group.push({
          name,
          value,
          important,
          selector: part,
          rule: rule.selector,
          conditions: rule.conditions.filter(condition => condition.type !== 'media' || condition.text),
          layer: rule.layer,
          references: varReferences(value).map(reference => ({ ...reference, node: resolve(element, reference.name) }))
        })
      }

      if (group.length > 0) {
        states.set(key, group)
      }

      break
    }
  }

  const computedStyle = getComputedStyle(element)
  const consumers = [...properties.keys()].sort().flatMap(property => {
    const declaration = winner(element, property)
    if (!declaration || !/var\(/i.test(declaration.value)) {
      return []
    }

    return {
      property,
      value: declaration.value,
      used: computedStyle.getPropertyValue(property).trim(),
      selector: declaration.selector,
      layer: declaration.layer,
      references: varReferences(declaration.value).map(reference => ({ ...reference, node: resolve(element, reference.name) }))
    }
  })

  const theme = (() => {
    for (let current = element; current; current = parentOf(current)) {
      const name = [...(current.classList ?? [])].find(item => item.startsWith('theme-'))
      if (name) {
        return { name, from: current === element ? null : describeElement(current) }
      }
    }

    return null
  })()

  // The element's classes that a rule matching it names, at rest or in a
  // state.
  const applies = rule => matching(element, rule).length > 0 || rule.parts.some(part => {
    const stripped = stripStates(part)
    return stripped.states.length > 0 && matches(element, stripped.selector)
  })
  const names = (name, part) => new RegExp(`\\.${name.replaceAll(/[$()*+.?[\\\]^{|}]/g, '\\$&')}(?![\\w-])`).test(part)
  const matchedClasses = [...element.classList].filter(name => rules.some(rule => rule.parts.some(part => names(name, part)) && applies(rule)))

  return {
    element: describeElement(element),
    classes: matchedClasses,
    prefix: readPrefix(rules),
    theme,
    consumers,
    states: [...states].map(([state, declarations]) => ({ state, declarations })),
    tokens: [...tokensSet.keys()].sort().map(name => resolve(element, name)),
    skipped
  }
}

// A rule to paste in tokens.css: `.btn-sm { --bs-btn-padding-x: .625rem; }`.
export const copyAsCss = node => `${node.selector === 'style attribute' ? node.on : node.selector} {\n  ${node.name}: ${node.computed};\n}`

const conditionsText = conditions => conditions.map(condition => `@${condition.type}${condition.text ? ` ${condition.text}` : ''}${condition.active === null ? ' (not evaluated)' : ''}`).join(' ')

// The token's row on the token reference (pages/tokens.html), keyed by its
// name without the prefix, or null for a token outside the prefix.
export const referenceUrl = (name, prefix) => (prefix === null || !name.startsWith(`--${prefix}`) ?
  null :
  `${import.meta.env.BASE_URL}pages/tokens.html#${encodeURIComponent(name.slice(2 + prefix.length))}`)

const tokenName = (name, prefix) => {
  const url = referenceUrl(name, prefix)
  const code = `<code class="name">${escapeHtml(name)}</code>`
  return url ? `<a class="reference" href="${escapeHtml(url)}" title="Open ${escapeHtml(name)} in the token reference">${code}</a>` : code
}

// Whether the token editor lists the token: an unlayered `:root` token of the
// page's prefix, outside at-rules, or one already edited (an inline style on
// <html>), the palette steps aside. The editor isn't on every page.
export const isRootToken = (node, prefix) => prefix !== null &&
  node.on === ':root' &&
  node.name.startsWith(`--${prefix}`) &&
  !isPalette(node.name.slice(2 + prefix.length)) &&
  (node.selector === 'style attribute' || (!node.layer && node.conditions.length === 0 && node.selector.split(',').some(selector => selector.trim() === ':root')))

// Whether the editor's Component tab takes the token: declared by a rule of
// the page's prefix, other than the root ones.
export const isComponentToken = (node, prefix) => prefix !== null &&
  Boolean(node.rule) &&
  node.on !== ':root' &&
  node.name.startsWith(`--${prefix}`)

// The Component tab's hand-off: the declaring rule, and the part that matched.
const editRule = node => JSON.stringify({
  selector: node.rule,
  conditions: node.conditions.map(({ type, text }) => `@${type}${text ? ` ${text}` : ''}`),
  matched: node.selector
})

const editButton = (node, prefix) => {
  if (!hasTokenEditor()) {
    return ''
  }

  if (isRootToken(node, prefix)) {
    return `<button type="button" class="edit" data-edit="${escapeHtml(node.name)}" aria-label="Edit ${escapeHtml(node.name)} in the token editor">Edit</button>`
  }

  return isComponentToken(node, prefix) ?
    `<button type="button" class="edit" data-edit="${escapeHtml(node.name)}" data-rule="${escapeHtml(editRule(node))}" aria-label="Edit ${escapeHtml(node.name)} on its rule in the token editor">Edit</button>` :
    ''
}

const renderStep = (node, prefix) => {
  if (node.missing) {
    return `
      <li class="step" data-token="${escapeHtml(node.name)}" data-missing="">
        <div class="step-head">${tokenName(node.name, prefix)}<span class="where">not set${node.computed ? `, registered value <code class="value">${escapeHtml(node.computed)}</code>` : ', so the fallback applies'}</span></div>
      </li>`
  }

  const where = node.selector === 'style attribute' ? `inline style on <code>${escapeHtml(node.on)}</code>` : `<code>${escapeHtml(node.selector)}</code> · ${escapeHtml(layerName(node.layer))}${node.conditions.length > 0 ? ` · ${escapeHtml(conditionsText(node.conditions))}` : ''}${node.from ? ` · on <code>${escapeHtml(node.from)}</code>` : ''}`
  const nested = node.references.length > 0 ? `<ol>${node.references.map(({ node: child, fallback }) => renderStep(child, prefix) + (child.missing && fallback !== null ? `<li class="step"><span class="where">fallback</span> <code class="value">${escapeHtml(fallback)}</code></li>` : '')).join('')}</ol>` : ''
  return `
    <li class="step" data-token="${escapeHtml(node.name)}" data-selector="${escapeHtml(node.selector)}" data-layer="${escapeHtml(node.layer ?? '')}" data-value="${escapeHtml(node.computed)}"${node.mismatch ? ' data-mismatch=""' : ''}>
      <div class="step-head">
        ${tokenName(node.name, prefix)}
        <span class="where">${where}</span>
        <button type="button" class="copy" data-copy="${escapeHtml(copyAsCss(node))}" aria-label="Copy ${escapeHtml(node.name)} as CSS">Copy as CSS</button>
        ${editButton(node, prefix)}
      </div>
      <div><code class="declared">${escapeHtml(node.value)}</code>${node.references.length > 0 || CSS_WIDE.test(node.value) ? ` → ${node.computed ? `<code class="value">${escapeHtml(node.computed)}</code>` : '<span class="where">no value</span>'}` : ''}${node.important ? ' <span class="flag">!important</span>' : ''}</div>
      ${node.live ? `<div class="where">The element is in the ${escapeHtml(node.live)} state right now: its value is <code class="value">${escapeHtml(node.computed)}</code>, see the state groups below.</div>` : ''}
      ${node.mismatch ? `<div class="flag">The browser computes <code>${escapeHtml(node.computed)}</code>: another declaration may win here.</div>` : ''}
      ${node.cycle ? '<div class="flag">Cycle: this token reads itself.</div>' : ''}
      ${nested}
    </li>`
}

const isColor = value => value && CSS.supports('color', value)

const renderPanel = data => {
  const consumers = data.consumers.length > 0 ?
    data.consumers.map(consumer => `
      <div class="property" data-property="${escapeHtml(consumer.property)}">
        <div><code class="name">${escapeHtml(consumer.property)}</code>: <code class="declared">${escapeHtml(consumer.value)}</code></div>
        <div class="where"><code>${escapeHtml(consumer.selector)}</code> · ${escapeHtml(layerName(consumer.layer))}</div>
        <div class="used">${isColor(consumer.used) ? `<span class="swatch" style="background: ${escapeHtml(consumer.used)}"></span>` : ''}<span>used value <code class="value">${escapeHtml(consumer.used)}</code></span></div>
        <ol>${consumer.references.map(({ node }) => renderStep(node, data.prefix)).join('')}</ol>
      </div>`).join('') :
    '<p class="empty">No property of this element reads a token.</p>'

  const states = data.states.map(({ state, declarations }) => `
    <details data-state="${escapeHtml(state)}">
      <summary>${escapeHtml(state.split(' ').map(item => (item.startsWith('::') ? item : `on ${item}`)).join(', '))} (${declarations.length})</summary>
      ${declarations.map(declaration => `
        <div class="property" data-token="${escapeHtml(declaration.name)}">
          <div class="step-head"><span><code class="name">${escapeHtml(declaration.name)}</code>: <code class="declared">${escapeHtml(declaration.value)}</code></span>${declaration.name.startsWith('--') ? editButton({ ...declaration, on: null }, data.prefix) : ''}</div>
          <div class="where"><code>${escapeHtml(declaration.selector)}</code> · ${escapeHtml(layerName(declaration.layer))}</div>
          ${declaration.references.length > 0 ? `<ol>${declaration.references.map(({ node }) => renderStep(node, data.prefix)).join('')}</ol>` : ''}
        </div>`).join('')}
    </details>`).join('')

  const prefix = data.prefix === null ? 'unknown' : (data.prefix === '' ? 'none' : `--${data.prefix}`)
  return `
    <header>
      <div>
        <h2 id="token-inspector-title" tabindex="-1">${escapeHtml(data.element)}</h2>
        <p class="meta">
          <span>Theme <strong data-theme="${escapeHtml(data.theme?.name ?? '')}">${data.theme ? escapeHtml(data.theme.name) : 'none'}</strong>${data.theme?.from ? ` from <code>${escapeHtml(data.theme.from)}</code>` : ''}</span>
          <span>Prefix <strong>${escapeHtml(prefix)}</strong></span>
        </p>
        ${data.classes.length > 0 ? `<ul class="classes" aria-label="Bootstrap classes">${data.classes.map(name => `<li><code>.${escapeHtml(name)}</code></li>`).join('')}</ul>` : ''}
      </div>
      <button type="button" class="close" aria-label="Close the token inspector" title="Close (Esc)">✕</button>
    </header>
    <div class="body">
      <h3>Properties that read tokens</h3>
      ${consumers}
      ${states ? `<h3>In other states</h3>${states}` : ''}
      ${data.tokens.length > 0 ? `<details class="set-here"><summary>Tokens set on this element (${data.tokens.length})</summary><ol>${data.tokens.map(node => renderStep(node, data.prefix)).join('')}</ol></details>` : ''}
      ${data.skipped.length > 0 ? `<p class="note">Skipped ${data.skipped.length} cross-origin stylesheet${data.skipped.length > 1 ? 's' : ''}: their rules can't be read.</p>` : ''}
      <p class="note">${hasTokenEditor() ? 'Edit opens the token in the token editor, a component token on the rule that declares it. ' : ''}Copy as CSS gives a rule to paste in a config's <code>tokens.css</code>.</p>
    </div>`
}

// Mounts the inspector, off until `toggle()`. `onChange(on)` reports the state.
export function mountTokenInspector({ onChange = () => {} } = {}) {
  let host
  let outline
  let box
  let selectedBox
  let panel
  let selected
  let hovered

  const place = (target, element, label) => {
    if (!element?.isConnected) {
      target.style.display = 'none'
      return
    }

    const rect = element.getBoundingClientRect()
    target.style.cssText = `display: block; left: ${rect.left}px; top: ${rect.top}px; width: ${rect.width}px; height: ${rect.height}px;`
    if (label) {
      target.querySelector('.label').textContent = describeElement(element)
    }
  }

  const redraw = () => {
    // The root and the body would cover the whole page.
    place(box, hovered === document.documentElement || hovered === document.body ? null : hovered, true)
    place(selectedBox, selected)
  }

  const raise = () => {
    // Top layer elements stack in the order they entered it.
    for (const layer of [outline, panel]) {
      if (layer.matches(':popover-open')) {
        layer.hidePopover()
        layer.showPopover()
      }
    }
  }

  const render = ({ focus = false } = {}) => {
    if (!selected?.isConnected) {
      return
    }

    const data = inspect(selected)
    panel.innerHTML = renderPanel(data)
    panel.dataset.element = data.element
    // Away from the element: on the left when it sits on the right half. The
    // shadow root is always left to right (`all: initial`).
    const rect = selected.getBoundingClientRect()
    panel.classList.toggle('start', rect.left + (rect.width / 2) > innerWidth / 2)
    if (!panel.matches(':popover-open')) {
      panel.showPopover()
    }

    raise()
    redraw()
    if (focus) {
      panel.querySelector('h2').focus()
    }
  }

  const select = (element, options) => {
    selected = element
    render(options)
  }

  const closePanel = () => {
    const previous = selected
    selected = undefined
    if (panel.matches(':popover-open')) {
      panel.hidePopover()
    }

    redraw()
    return previous
  }

  const fromEvent = event => {
    const [target] = event.composedPath()
    return target instanceof Element && !isSkipped(target) ? target : null
  }

  const onMove = event => {
    const target = fromEvent(event)
    if (target !== hovered) {
      hovered = target
      redraw()
    }
  }

  const onClick = event => {
    const target = fromEvent(event)
    if (!target) {
      return
    }

    event.preventDefault()
    event.stopImmediatePropagation()
    select(target, { focus: false })
  }

  // Swallow the press too, so a click doesn't also open a menu or a dialog.
  const onPress = event => {
    if (fromEvent(event)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  const onKey = event => {
    const [target] = event.composedPath()
    const inPanel = target instanceof Node && host.shadowRoot.contains(target)
    // The toolbar's panel and the page switcher, when open, keep their keys.
    const root = target instanceof Node ? target.getRootNode() : null
    if (!inPanel && root instanceof ShadowRoot && root.querySelector('dialog[open]')) {
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopImmediatePropagation()
      const previous = closePanel()
      inspector.toggle(false)
      if (inPanel && previous?.isConnected) {
        previous.focus({ preventScroll: true })
      }
    } else if (event.key === 'Enter' && !inPanel && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const focused = document.activeElement
      if (focused && focused !== document.body && !isSkipped(focused)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        hovered = focused
        select(focused, { focus: true })
      }
    }
  }

  const onPanelClick = event => {
    const button = event.target.closest('button')
    if (!button) {
      return
    }

    if (button.classList.contains('close')) {
      const previous = closePanel()
      previous?.focus({ preventScroll: true })
    } else if (button.dataset.copy) {
      navigator.clipboard.writeText(button.dataset.copy).then(() => 'Copied', () => 'Copy failed').then(text => {
        button.textContent = text
        setTimeout(() => {
          button.textContent = 'Copy as CSS'
        }, 1500)
      })
    } else if (button.dataset.edit) {
      // The panel sits in the top layer, above the editor: leave the mode.
      inspector.toggle(false)
      const { matched, ...rule } = button.dataset.rule ? JSON.parse(button.dataset.rule) : {}
      openTokenEditor(button.dataset.rule ? { token: button.dataset.edit, rule, matched } : { token: button.dataset.edit })
    }
  }

  // A stylesheet that loads (a config switch, ?css=dist, HMR) changes the
  // rules: inspect again.
  let pending = 0
  const onLoad = event => {
    if (selected && (event.target instanceof HTMLLinkElement || event.target instanceof HTMLStyleElement)) {
      clearTimeout(pending)
      pending = setTimeout(() => render(), 50)
    }
  }

  const observer = new MutationObserver(records => {
    if (selected && records.some(record => [...record.addedNodes, ...record.removedNodes].some(node => node instanceof HTMLStyleElement || node instanceof HTMLLinkElement))) {
      clearTimeout(pending)
      pending = setTimeout(() => render(), 50)
    }
  })

  const WINDOW_EVENTS = [['scroll', redraw], ['resize', redraw]]

  const show = () => {
    host = document.createElement('div')
    host.id = HOST_ID
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML = `
      <style>${styles}</style>
      <div class="outline" popover="manual" aria-hidden="true">
        <div class="box"><span class="label"></span></div>
        <div class="box selected"></div>
      </div>
      <section class="panel" popover="manual" role="dialog" aria-labelledby="token-inspector-title"></section>`
    outline = shadow.querySelector('.outline')
    box = outline.querySelector('.box')
    selectedBox = outline.querySelector('.selected')
    panel = shadow.querySelector('.panel')
    panel.addEventListener('click', onPanelClick)
    document.body.append(host)
    outline.showPopover()

    document.addEventListener('pointermove', onMove, { capture: true, passive: true })
    document.addEventListener('click', onClick, { capture: true })
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick']) {
      document.addEventListener(type, onPress, { capture: true })
    }

    document.addEventListener('keydown', onKey, { capture: true })
    document.addEventListener('load', onLoad, { capture: true })
    observer.observe(document.head, { childList: true })
    for (const [type, listener] of WINDOW_EVENTS) {
      window.addEventListener(type, listener, { capture: true, passive: true })
    }
  }

  const hide = () => {
    document.removeEventListener('pointermove', onMove, { capture: true })
    document.removeEventListener('click', onClick, { capture: true })
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick']) {
      document.removeEventListener(type, onPress, { capture: true })
    }

    document.removeEventListener('keydown', onKey, { capture: true })
    document.removeEventListener('load', onLoad, { capture: true })
    observer.disconnect()
    for (const [type, listener] of WINDOW_EVENTS) {
      window.removeEventListener(type, listener, { capture: true })
    }

    clearTimeout(pending)
    host.remove()
    host = undefined
    selected = undefined
    hovered = undefined
  }

  const inspector = {
    get on() {
      return Boolean(host)
    },
    toggle(on = !host) {
      if (on === Boolean(host)) {
        return
      }

      if (on) {
        show()
      } else {
        hide()
      }

      onChange(on)
    }
  }

  return inspector
}
