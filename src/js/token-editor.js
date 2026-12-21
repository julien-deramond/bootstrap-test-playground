// Token editor: a side sheet (a sheet above the pill on small screens) that edits the
// root tokens of the page live, and exports the result as tokens.css, as a
// Sass `with (…)` block, or, on the dev server, as a new config. It opens
// from the settings panel's "Edit tokens" and with Alt+Shift+E (see
// toolbar.js), and `openTokenEditor({ token })` opens it on one token.
//
// It isn't modal, unlike the settings panel: the page stays usable while it's
// open. It renders in its own shadow root, like the toolbar.
//
// The tokens are the unlayered `:root` custom properties of the loaded
// stylesheets, the palette steps aside (computed at compile time, see
// token-edits.js), grouped like scss/_root.scss. Edits are stored and applied
// by public/playground-prefs.js, per config, so they're there before first
// paint and follow config switches. "Copy link" doesn't carry them.

import { categories, parseConfig } from './configs.js'
import { styleRules, themeColors, tokenPrefix } from './theme-colors.js'
import {
  addPrefix, GROUPS, groupOf, isPalette, KEYWORDS, lightDark, parseLength, stripPrefix, tokenKind, tokenNotes, tokensCss, withBlock
} from './token-edits.js'

const OPEN_KEY = 'bootstrap-playground-token-editor-open'
const SAVED_KEY = 'bootstrap-playground-token-editor-saved'
const REPOSITORY_URL = 'https://github.com/julien-deramond/bootstrap-test-playground'
const UNITS = ['rem', 'px', 'em', '%', '']

const styles = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  dialog {
    position: fixed;
    inset: 12px 12px 56px auto;
    z-index: 2147483000;
    display: none;
    flex-direction: column;
    inline-size: min(400px, calc(100vw - 24px));
    max-inline-size: none;
    block-size: auto;
    max-block-size: none;
    padding: 0;
    margin: 0;
    font: 12px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #e6e6e6;
    direction: ltr;
    background: rgb(24 24 27);
    border: 1px solid rgb(255 255 255 / .14);
    border-radius: 12px;
    box-shadow: 0 12px 40px rgb(0 0 0 / .4);
    scrollbar-color: rgb(255 255 255 / .25) transparent;
  }
  dialog[open] { display: flex; }
  @media (max-width: 575.98px) {
    /* Above the pill, which stays usable. */
    dialog { inset: auto 6px 50px; inline-size: auto; max-block-size: 60dvh; }
  }
  header, .tools, .export { padding: 10px 14px; border-block-end: 1px solid rgb(255 255 255 / .1); }
  header { display: flex; gap: 8px; align-items: center; }
  h2 { flex: 1; margin: 0; font-size: 13px; }
  h2 span { font-weight: 400; opacity: .6; }
  button, input, select, textarea { font: inherit; color: inherit; }
  button { cursor: pointer; background: transparent; border: 0; }
  :is(button, a, input, select, summary, textarea):focus-visible { outline: 2px solid #7aa7ff; outline-offset: 1px; }
  a { color: #9ab8ff; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  kbd { font: inherit; font-size: 10px; opacity: .75; }
  [hidden] { display: none !important; }
  .icon { display: inline-grid; place-items: center; min-inline-size: 26px; block-size: 26px; padding: 0 6px; border-radius: 999px; }
  .icon:hover, .action:hover { background: rgb(255 255 255 / .1); }
  .action { padding: 4px 10px; font-weight: 600; border: 1px solid rgb(255 255 255 / .18); border-radius: 6px; }
  .action:disabled { cursor: default; opacity: .45; }
  .field, .filter {
    min-inline-size: 0;
    padding: 4px 6px;
    background: rgb(255 255 255 / .06);
    border: 1px solid rgb(255 255 255 / .18);
    border-radius: 6px;
  }
  .filter { inline-size: 100%; padding: 5px 8px; }
  ::placeholder { color: inherit; opacity: .5; }
  select.field option { color: #111; }
  .context { margin: 6px 0 0; font-size: 11px; opacity: .7; }
  .note { margin: 6px 0 0; padding: 6px 8px; font-size: 11px; background: rgb(255 200 80 / .1); border-radius: 6px; }
  .groups { flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; }
  details.group { border-block-end: 1px solid rgb(255 255 255 / .08); }
  details.group > summary { display: flex; gap: 6px; align-items: baseline; padding: 8px 14px; font-weight: 600; cursor: pointer; }
  details.group > summary span { font-weight: 400; opacity: .55; }
  details.group > summary .edited-count { color: #ffd27a; opacity: 1; }
  .token { padding: 6px 14px 8px; }
  .token + .token { border-block-start: 1px solid rgb(255 255 255 / .05); }
  .token.edited { background: rgb(255 210 122 / .06); }
  .token-head { display: flex; gap: 6px; align-items: center; min-block-size: 22px; }
  .token-head code { flex: 1; overflow-wrap: anywhere; font-size: 12px; font-weight: 600; }
  .token.edited .token-head code::after { margin-inline-start: 6px; font-family: system-ui, sans-serif; font-size: 10px; font-weight: 400; color: #ffd27a; content: "edited"; }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-block-start: 4px; }
  .controls .raw { flex: 1 1 12em; }
  .controls label { display: inline-flex; flex: 1 1 140px; gap: 4px; align-items: center; min-inline-size: 0; }
  .controls label .field { flex: 1; inline-size: 100%; }
  .controls input[type="number"] { inline-size: 6em; }
  .controls input[type="range"] { flex: 1 1 100px; accent-color: #7aa7ff; }
  .swatch { flex: none; inline-size: 18px; block-size: 18px; border-radius: 4px; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .3); }
  .light { color-scheme: light; }
  .dark { color-scheme: dark; }
  .token .note { margin-block-start: 4px; }
  .remint { display: flex; gap: 6px; align-items: center; padding: 6px 14px 8px; }
  .remint label { flex: 1; }
  .empty { padding: 12px; text-align: center; opacity: .6; }
  .export { border-block-start: 1px solid rgb(255 255 255 / .1); border-block-end: 0; }
  .export-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .segmented { display: inline-flex; overflow: hidden; border: 1px solid rgb(255 255 255 / .18); border-radius: 6px; }
  .segmented label { position: relative; padding: 3px 9px; cursor: pointer; }
  .segmented label + label { border-inline-start: 1px solid rgb(255 255 255 / .18); }
  .segmented label:has(> input:checked) { color: #111; background: #e6e6e6; }
  .segmented label:has(> input:focus-visible) { outline: 2px solid #7aa7ff; outline-offset: -2px; }
  .segmented input { position: absolute; inset: 0; margin: 0; opacity: 0; pointer-events: none; }
  .spacer { flex: 1; }
  pre {
    max-block-size: 160px;
    padding: 8px;
    margin: 8px 0 0;
    overflow: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    white-space: pre;
    background: rgb(255 255 255 / .04);
    border: 1px solid rgb(255 255 255 / .1);
    border-radius: 6px;
  }
  .save { margin-block-start: 8px; }
  .save summary { font-weight: 600; cursor: pointer; }
  .save form { display: grid; grid-template-columns: 6.5em 1fr; gap: 6px; align-items: center; margin-block-start: 6px; }
  .save form .action { grid-column: 2; justify-self: start; }
  .status { grid-column: 1 / -1; margin: 0; font-size: 11px; }
  .status:empty { display: none; }
  .status ol { padding-inline-start: 18px; margin: 4px 0 0; }
`

const escapeHtml = value => String(value).replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`)
// Notes write code in backticks and emphasis in asterisks.
const inline = text => escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

// The rules that hold the root tokens: unlayered and outside at-rules, on a
// selector list that has `:root`. `@layer` and `@media` rules are left out,
// so dark-mode overrides like `--shadow-strength: 2.4` don't count as defaults.
const isRootRule = rule => {
  for (let parent = rule.parentRule; parent; parent = parent.parentRule) {
    if (!(parent instanceof CSSStyleRule)) {
      return false
    }
  }

  return rule.selectorText.split(',').some(selector => selector.trim() === ':root')
}

// `{ name: value }` for every root token of the page, unprefixed, the last
// declaration winning, like the cascade, and the palette's hues, for the
// color fields' suggestions and "Remint from a hue".
function readTokens(prefix) {
  const tokens = {}
  const hues = new Set()
  for (const rule of styleRules()) {
    if (!isRootRule(rule)) {
      continue
    }

    for (const property of rule.style) {
      if (property.startsWith(`--${prefix}`)) {
        const name = property.slice(prefix.length + 2)
        if (isPalette(name)) {
          hues.add(name.replace(/-\d+$/, ''))
        } else {
          tokens[name] = stripPrefix(rule.style.getPropertyValue(property).trim(), prefix)
        }
      }
    }
  }

  return { tokens, hues: [...hues] }
}

let editor
export const openTokenEditor = options => editor?.open(options)
// The editor isn't mounted on embedded views nor on the home page.
export const hasTokenEditor = () => editor !== undefined

// `configs` is `virtual:playground-configs`, `swappable` whether the page uses
// the shared stylesheets (see configs.js), and `onToggle(open)` hears the
// editor open and close.
export function mountTokenEditor({ configs, swappable, onToggle = () => {} }) {
  const prefs = window.playgroundPrefs
  const host = document.createElement('div')
  host.id = 'playground-token-editor'
  const shadow = host.attachShadow({ mode: 'open' })
  const dev = import.meta.env.DEV
  const configNamed = name => configs.find(config => config.name === name)

  shadow.innerHTML = `
    <style>${styles}</style>
    <dialog aria-labelledby="token-editor-title">
      <header>
        <h2 id="token-editor-title">Root tokens <span class="edit-count"></span></h2>
        <button type="button" class="icon close" aria-label="Close" title="Close (Esc)">&#x2715;</button>
      </header>
      <div class="tools">
        <input type="search" class="filter" aria-label="Filter tokens" autocomplete="off" spellcheck="false">
        <p class="context"></p>
      </div>
      <div class="groups"></div>
      <div class="export">
        <div class="export-row">
          <div class="segmented" role="radiogroup" aria-label="Export as">
            <label><input type="radio" name="export" value="css" checked>tokens.css</label>
            <label><input type="radio" name="export" value="sass">Sass <code>with ()</code></label>
          </div>
          <button type="button" class="action copy">Copy</button>
          <span class="spacer"></span>
          <button type="button" class="action reset-all">Reset all</button>
        </div>
        <pre class="export-code" tabindex="0" aria-label="Export"></pre>
        <details class="save"${dev ? '' : ' hidden'}>
          <summary>Save as config</summary>
          <form novalidate>
            <label for="save-name">Name</label>
            <input id="save-name" class="field" name="name" required pattern="[a-z0-9][a-z0-9\\-]*" autocomplete="off" spellcheck="false" aria-describedby="save-name-help">
            <span></span><span id="save-name-help" class="context">Lowercase letters, digits and dashes</span>
            <label for="save-category">Category</label>
            <select id="save-category" class="field" name="category"></select>
            <label for="save-description">Description</label>
            <input id="save-description" class="field" name="description" autocomplete="off">
            <button type="submit" class="action">Save</button>
            <div class="status" role="status"></div>
          </form>
        </details>
      </div>
    </dialog>`

  const dialog = shadow.querySelector('dialog')
  const filter = shadow.querySelector('.filter')
  const groupsBox = shadow.querySelector('.groups')
  const context = shadow.querySelector('.context')
  const editCount = shadow.querySelector('.edit-count')
  const exportCode = shadow.querySelector('.export-code')
  const copyButton = shadow.querySelector('.copy')
  const resetAll = shadow.querySelector('.reset-all')
  const saveBox = shadow.querySelector('.save')
  const saveForm = shadow.querySelector('form')
  const saveStatus = shadow.querySelector('.status')

  shadow.querySelector('#save-category').innerHTML = categories
    .filter(({ id }) => id !== 'baseline')
    .map(({ id, label }) => `<option value="${escapeHtml(id)}"${id === 'other' ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')

  // What the page is styled by now, and what it holds.
  let state = {}
  const read = () => {
    const current = prefs.effective()
    const key = prefs.editKey(current)
    const prefix = tokenPrefix()
    const { themes } = themeColors()
    const issue = key.startsWith('issue:')
    // A composition (`square+dark-first`) saves from its base, with its
    // layers' tokens.css (src/js/config-composition.js).
    const { base, layers } = issue ? { base: key.slice('issue:'.length), layers: [] } : parseConfig(current.config, configs)
    state = {
      current, key, prefix, themes, issue, base, layers, ...readTokens(prefix), edits: prefs.readEdits(key).tokens
    }
  }

  const valueOf = name => state.edits[name] ?? state.tokens[name] ?? ''
  const live = value => addPrefix(value, state.prefix)

  // The typed controls of a token, next to its raw text field.
  const swatch = (value, mode = '') => `<span class="swatch${mode ? ` ${mode}` : ''}" style="background: ${escapeHtml(live(value))}"></span>`
  const controls = (name, kind) => {
    const value = valueOf(name)
    const label = `--${name}`
    const raw = `<input class="field raw" data-part="raw" value="${escapeHtml(value)}" aria-label="${label} value" spellcheck="false" autocomplete="off"${kind === 'readonly' ? ' readonly' : ''}${kind.includes('color') || kind === 'light-dark' ? ' list="token-palette"' : ''}>`
    if (kind === 'color') {
      return `${swatch(value)}${raw}`
    }

    if (kind === 'light-dark') {
      const pair = lightDark(value) ?? { light: value, dark: value }
      return ['light', 'dark'].map(mode => `
        <label>${swatch(pair[mode], mode)}<span>${mode === 'light' ? 'Light' : 'Dark'}</span>
          <input class="field" data-part="${mode}" value="${escapeHtml(pair[mode])}" aria-label="${label} in ${mode} mode" list="token-palette" spellcheck="false" autocomplete="off">
        </label>`).join('') + raw
    }

    const length = parseLength(value)
    if (kind === 'length' && length) {
      const range = /^(spacer|radius)-/.test(name) && ['rem', ''].includes(length.unit) ?
        `<input type="range" data-part="range" min="0" max="${name.startsWith('radius') ? 3 : 8}" step=".0625" value="${length.number}" aria-label="${label} in rem">` :
        ''
      return `
        <input type="number" class="field" data-part="number" step="any" value="${length.number}" aria-label="${label} number">
        <select class="field" data-part="unit" aria-label="${label} unit">${UNITS.map(unit => `<option${unit === length.unit ? ' selected' : ''} value="${unit}">${unit || 'none'}</option>`).join('')}</select>
        ${range}${raw}`
    }

    if (kind === 'number' && length) {
      return `<input type="number" class="field" data-part="number" step="any" value="${length.number}" aria-label="${label} number">${raw}`
    }

    if (kind === 'keyword') {
      const options = [...new Set([value, ...KEYWORDS[name]])]
      return `<select class="field" data-part="keyword" aria-label="${label} keyword">${options.map(option => `<option${option === value ? ' selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select>${raw}`
    }

    return raw
  }

  const note = ({ text, issue }) => `<p class="note">${inline(text)}${issue ? ` <a href="${REPOSITORY_URL}/issues/${issue}" target="_blank" rel="noopener">#${issue}</a>` : ''}</p>`

  const row = name => {
    const kind = tokenKind(name, state.tokens[name], state.themes)
    const edited = name in state.edits
    return `
      <div class="token${edited ? ' edited' : ''}" data-token="${escapeHtml(name)}" data-kind="${kind}">
        <div class="token-head">
          <code>--${escapeHtml(name)}</code>
          <button type="button" class="icon reset-token" aria-label="Reset --${escapeHtml(name)}" title="Back to ${escapeHtml(state.tokens[name])}"${edited ? '' : ' hidden'}>&#x21BA;</button>
        </div>
        <div class="controls">${controls(name, kind)}</div>
        ${tokenNotes(name, state.themes).map(note).join('')}
      </div>`
  }

  const remint = theme => `
    <div class="remint" data-remint="${escapeHtml(theme)}">
      <label for="remint-${escapeHtml(theme)}">Remint <code>${escapeHtml(theme)}</code> from a hue</label>
      <select class="field" id="remint-${escapeHtml(theme)}" data-part="remint">
        <option value="">Pick a hue…</option>${state.hues.map(hue => `<option>${escapeHtml(hue)}</option>`).join('')}
      </select>
    </div>`

  const openGroups = new Set()

  const renderList = () => {
    const names = Object.keys(state.tokens)
    const groups = GROUPS.map(group => ({ ...group, names: names.filter(name => groupOf(name, state.themes) === group.id) }))
      .filter(group => group.names.length > 0)
    // Keep the focus on the same control across renders.
    const holder = shadow.activeElement?.closest('[data-token], [data-remint]')
    const focusKey = holder && [holder.dataset.token ?? holder.dataset.remint, shadow.activeElement.dataset.part]

    groupsBox.innerHTML = `
      <datalist id="token-palette">${state.hues.flatMap(hue => [100, 300, 500, 700, 900].map(step => `<option value="var(--${escapeHtml(hue)}-${step})">`)).join('')}</datalist>
      ${groups.map(group => {
        const edited = group.names.filter(name => name in state.edits).length
        const rows = group.id === 'theme' ?
          state.themes.map(theme => remint(theme) + group.names.filter(name => name.startsWith(`${theme}-`)).map(row).join('')).join('') :
          group.names.map(row).join('')
        return `
          <details class="group" data-group="${group.id}"${openGroups.has(group.id) ? ' open' : ''}>
            <summary>${escapeHtml(group.label)} <span>${group.names.length}</span>${edited ? ` <span class="edited-count">${edited} edited</span>` : ''}</summary>
            ${rows}
          </details>`
      }).join('')}
      <p class="empty" hidden>No matching token</p>`

    if (focusKey) {
      const [id, part] = focusKey
      const target = shadow.querySelector(`[data-token="${CSS.escape(id)}"] [data-part="${part}"], [data-remint="${CSS.escape(id)}"] [data-part="${part}"]`)
      target?.focus()
    }

    applyFilter()
  }

  const renderSummary = () => {
    const count = Object.keys(state.edits).length
    editCount.textContent = count ? `· ${plural(count, 'edit')}` : ''
    const where = state.issue ? `the <code>${escapeHtml(state.base)}</code> reproduction` :
      state.layers.length > 0 ? `the <code>${escapeHtml([state.base === 'working' ? 'src/styles/' : state.base, ...state.layers].join(' + '))}</code> composition` :
        state.base === 'working' ? '<code>src/styles/</code>' : `the <code>${escapeHtml(state.base)}</code> config`
    context.innerHTML = `Edits apply to ${where} only, in this browser, until reset. <em>Copy link</em> doesn't carry them.${state.current.css === 'dist' ? ' With the CSS from dist, the Sass export needs a Sass build.' : ''}`
    filter.placeholder = `Filter ${Object.keys(state.tokens).length} tokens…`
    resetAll.disabled = count === 0
    const sass = shadow.querySelector('input[name="export"][value="sass"]').checked
    const config = configNamed(state.base)
    exportCode.textContent = count === 0 ? '/* No edits yet: change a token above, and its export shows here. */' : sass ?
      withBlock(state.edits, {
        tokens: state.tokens, themes: state.themes, base: state.base, layers: state.layers, tokensOnly: state.base === 'working' || state.issue || (config?.tokensOnly ?? true), dist: state.current.css === 'dist'
      }) :
      tokensCss(state.edits, { base: state.base, layers: state.layers })
    saveBox.hidden = !dev || state.issue || !swappable
  }

  const render = () => {
    read()
    renderList()
    renderSummary()
  }

  const applyFilter = () => {
    const words = filter.value.toLowerCase().replace(/^--/, '').split(/\s+/).filter(Boolean)
    let found = 0
    for (const group of shadow.querySelectorAll('details.group')) {
      let visible = 0
      for (const item of group.querySelectorAll('.token')) {
        const match = words.every(word => item.dataset.token.includes(word))
        item.hidden = !match
        visible += match
      }

      for (const item of group.querySelectorAll('.remint')) {
        item.hidden = words.some(word => !item.dataset.remint.includes(word))
      }

      group.hidden = visible === 0
      group.open = words.length > 0 ? visible > 0 : openGroups.has(group.dataset.group)
      found += visible
    }

    shadow.querySelector('.empty').hidden = found > 0
  }

  // Stores one token's value, unprefixed; its default, or nothing, removes the edit.
  const setToken = (name, value) => {
    const clean = stripPrefix(value.trim(), state.prefix)
    if (!clean || clean === state.tokens[name]) {
      delete state.edits[name]
    } else {
      state.edits[name] = clean
    }

    prefs.saveEdits({ prefix: state.prefix, tokens: state.edits }, state.key)
  }

  // Brings a token's other controls in line with the one that changed.
  const syncRow = (item, value, except) => {
    const name = item.dataset.token
    const set = (part, next) => {
      const input = item.querySelector(`[data-part="${part}"]`)
      if (input && input !== except) {
        input.value = next
      }
    }

    set('raw', value)
    const pair = lightDark(value)
    if (pair) {
      set('light', pair.light)
      set('dark', pair.dark)
    }

    const length = parseLength(value)
    if (length) {
      set('number', length.number)
      set('unit', length.unit)
      set('range', length.number)
    }

    for (const [index, swatchElement] of item.querySelectorAll('.swatch').entries()) {
      const part = pair ? [pair.light, pair.dark][index] : value
      swatchElement.style.background = live(part ?? value)
    }

    const edited = name in state.edits
    item.classList.toggle('edited', edited)
    item.querySelector('.reset-token').hidden = !edited
    const group = item.closest('details.group')
    const count = [...group.querySelectorAll('.token.edited')].length
    let badge = group.querySelector('summary .edited-count')
    if (count && !badge) {
      badge = document.createElement('span')
      badge.className = 'edited-count'
      group.querySelector('summary').append(' ', badge)
    }

    if (badge) {
      badge.textContent = count ? `${count} edited` : ''
    }
  }

  shadow.addEventListener('input', event => {
    const input = event.target
    if (input === filter) {
      applyFilter()
      return
    }

    const item = input.closest('.token')
    if (!item || item.dataset.kind === 'readonly') {
      return
    }

    const { part } = input.dataset
    const name = item.dataset.token
    const field = selector => item.querySelector(`[data-part="${selector}"]`).value
    const value = {
      raw: () => input.value,
      light: () => `light-dark(${input.value}, ${field('dark')})`,
      dark: () => `light-dark(${field('light')}, ${input.value})`,
      number: () => `${input.value}${item.querySelector('[data-part="unit"]')?.value ?? ''}`,
      unit: () => `${field('number')}${input.value}`,
      range: () => (input.value === '0' ? '0' : `${input.value}rem`),
      keyword: () => input.value
    }[part]?.()
    if (value === undefined) {
      return
    }

    setToken(name, value)
    syncRow(item, value || state.tokens[name], input)
    renderSummary()
  })

  shadow.addEventListener('change', event => {
    const input = event.target
    if (input.name === 'export') {
      renderSummary()
    } else if (input.dataset.part === 'remint' && input.value) {
      const theme = input.closest('[data-remint]').dataset.remint
      for (const [key, value] of Object.entries(prefs.themeTokens(input.value, ''))) {
        if (`${theme}-${key}` in state.tokens) {
          setToken(`${theme}-${key}`, value)
        }
      }

      input.value = ''
      render()
    }
  })

  // Which groups are open survives renders, but not a filter.
  groupsBox.addEventListener('toggle', event => {
    if (event.target.matches('details.group') && !filter.value) {
      if (event.target.open) {
        openGroups.add(event.target.dataset.group)
      } else {
        openGroups.delete(event.target.dataset.group)
      }
    }
  }, true)

  shadow.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) {
      return
    }

    if (button.classList.contains('close')) {
      close()
    } else if (button.classList.contains('reset-token')) {
      const item = button.closest('.token')
      setToken(item.dataset.token, '')
      item.querySelector('[data-part="raw"]').focus()
      render()
    } else if (button === resetAll) {
      state.edits = {}
      prefs.saveEdits({ prefix: state.prefix, tokens: {} }, state.key)
      render()
      filter.focus()
    } else if (button === copyButton) {
      navigator.clipboard.writeText(exportCode.textContent).then(() => 'Copied', () => 'Copy failed').then(text => {
        copyButton.textContent = text
        setTimeout(() => {
          copyButton.textContent = 'Copy'
        }, 1500)
      })
    }
  })

  // Escape clears the filter first, then closes the editor.
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') {
      return
    }

    event.preventDefault()
    if (event.target === filter && filter.value) {
      filter.value = ''
      applyFilter()
    } else {
      close()
    }
  })

  // Dev only: saves the config being viewed, with the edits, as configs/<name>/.
  // The dev server then sees a new folder and reloads every page.
  const post = body => fetch(`${import.meta.env.BASE_URL}__playground/save-config`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }).then(async response => ({ status: response.status, ...(await response.json()) }))

  saveForm.addEventListener('submit', async event => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(saveForm))
    const body = {
      name: data.name.trim(), from: state.base, layers: state.layers, tokensCss: Object.keys(state.edits).length > 0 ? tokensCss(state.edits, { base: state.base, layers: state.layers }) : '', description: data.description.trim(), category: data.category
    }
    saveStatus.textContent = 'Saving…'
    let result = await post(body).catch(error => ({ status: 0, error: error.message }))
    if (result.status === 409) {
      // eslint-disable-next-line no-alert
      if (!window.confirm(`configs/${body.name}/ already exists. Overwrite its style files?`)) {
        saveStatus.textContent = 'Not saved.'
        return
      }

      result = await post({ ...body, force: true }).catch(error => ({ status: 0, error: error.message }))
    }

    if (result.status !== 200) {
      saveStatus.textContent = `Not saved: ${result.error}`
      return
    }

    // The edits are in the new config's tokens.css now.
    try {
      sessionStorage.setItem(SAVED_KEY, body.name)
      sessionStorage.setItem(OPEN_KEY, '1')
    } catch {}

    prefs.saveEdits({ prefix: state.prefix, tokens: {} }, state.key)
    prefs.save({ config: body.name })
    showSaved(body.name)
  })

  // What's left to do by hand after a save, per CLAUDE.md. Shown again after
  // the reload the new folder triggers.
  const showSaved = name => {
    saveBox.open = true
    saveStatus.innerHTML = `Saved <code>configs/${escapeHtml(name)}/</code>. Left to do by hand:<ol>
      <li>Fill in its <code>README.md</code>: what it stresses, pages to check, known gaps.</li>
      <li>Run <code>npm run configs-table</code>, <code>npm run check-configs</code> and <code>npm run audit-tokens</code>.</li></ol>`
  }

  // Follow the config, the color mode and saves from other tabs. Stylesheets
  // swap after the preference changes, so read the tokens again once they have.
  const refresh = () => {
    if (dialog.open) {
      render()
    }
  }

  window.addEventListener('playground-prefs', () => {
    if (dialog.open && prefs.editKey(prefs.effective()) !== state.key) {
      render()
    }
  })
  window.addEventListener('storage', refresh)
  let pending = 0
  new MutationObserver(() => {
    cancelAnimationFrame(pending)
    pending = requestAnimationFrame(refresh)
  }).observe(document.head, { childList: true })

  const remember = open => {
    try {
      sessionStorage.setItem(OPEN_KEY, open ? '1' : '')
    } catch {}
  }

  const open = ({ token } = {}) => {
    if (!dialog.open) {
      dialog.show()
      remember(true)
      onToggle(true)
    }

    render()
    if (token) {
      const name = token.replace(/^--/, '').replace(new RegExp(`^${state.prefix}`), '')
      filter.value = name
      applyFilter()
      shadow.querySelector(`[data-token="${CSS.escape(name)}"] [data-part]`)?.focus()
    } else {
      filter.focus()
    }
  }

  const close = () => {
    if (!dialog.open) {
      return
    }

    dialog.close()
    remember(false)
    onToggle(false)
  }

  const toggle = () => (dialog.open ? close() : open())

  document.body.append(host)
  editor = { open, close, toggle }

  let reopen = false
  let saved = ''
  try {
    reopen = sessionStorage.getItem(OPEN_KEY) === '1'
    saved = sessionStorage.getItem(SAVED_KEY) ?? ''
    sessionStorage.removeItem(SAVED_KEY)
  } catch {}

  if (reopen) {
    open()
  }

  if (saved) {
    showSaved(saved)
  }

  return {
    ...editor,
    get on() {
      return dialog.open
    }
  }
}
