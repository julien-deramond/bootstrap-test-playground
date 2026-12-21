// Floating playground configurator on example pages. A small pill sums up the
// current state (config, color mode, direction, language, hue, text size, zoom, dist, token edits) and opens a panel
// with every customization axis: color mode, direction, language and where Bootstrap
// comes from, the primary hue, the text size and zoom, and the saved configs by category. It renders
// in a shadow root with its own styles, so it neither inherits from nor leaks
// into the Bootstrap page under test. Preferences are applied by
// public/playground-prefs.js, which runs in <head> before first paint.
//
// Keyboard shortcuts (Alt+Shift, Option+Shift on macOS):
//   P  open or close the panel
//   T  cycle color mode (auto, light, dark, then the config's own modes)
//   D  toggle direction (LTR, RTL)
//   O  show or hide the tab order (see tab-order.js)
//   B  show or hide the breakpoint indicator (see breakpoint-indicator.js)
//   I  inspect the tokens of an element (see token-inspector.js)
//   E  open or close the token editor (see token-editor.js)
// Ctrl+K (⌘K on macOS) opens the page switcher, see palette.js.
// None of them fires while typing in a text field of the page, see shortcuts.js.
//
// The panel is a modal <dialog>: it traps focus, and closes on Escape and on
// a click outside it. Its sections leave room for more axes later.
//
// On a first visit, a hint above the pill says what it does. It goes away for
// good once the panel opens, a shortcut is used or it's dismissed, and never
// shows under automation, so tests and screenshots don't see it.

import { mountBreakpointIndicator } from './breakpoint-indicator.js'
import {
  describeConfig, groupConfigs, joinConfig, parseConfig
} from './configs.js'
import { mountPalette, paletteShortcut } from './palette.js'
import { FONT_OPTIONS } from './fonts.js'
import { LANGUAGE_OPTIONS } from './languages.js'
import { siblings } from './page-index.js'
import { leftToPage } from './shortcuts.js'
import { mountTabOrder } from './tab-order.js'
import { mountTokenInspector } from './token-inspector.js'
import { mountTokenEditor } from './token-editor.js'

const HUES = ['default', 'indigo', 'violet', 'purple', 'pink', 'red', 'orange', 'amber', 'lime', 'green', 'teal', 'cyan', 'brown', 'gray']
const COLOR_MODES = ['auto', 'light', 'dark']
// The presets public/playground-prefs.js accepts, in percent.
const FONT_SIZES = ['100', '125', '150', '200', '62.5']
const ZOOMS = ['100', '125', '150', '200']
const OPEN_KEY = 'bootstrap-playground-toolbar-open'
const HINT_KEY = 'bootstrap-playground-toolbar-hint'
const REPOSITORY_URL = 'https://github.com/julien-deramond/bootstrap-test-playground'

// Lucide (ISC License), https://lucide.dev
const icon = paths => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
const ICONS = {
  home: icon('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  search: icon('<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>'),
  sliders: icon('<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>'),
  close: icon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>')
}

const styles = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  .dock, dialog {
    font: 12px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #e6e6e6;
  }
  .dock {
    position: fixed;
    inset-block-end: 12px;
    inset-inline-end: 12px;
    z-index: 2147483000;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    max-inline-size: calc(100vw - 24px);
  }
  .pill, .origin {
    background: rgb(24 24 27 / .92);
    border: 1px solid rgb(255 255 255 / .12);
    box-shadow: 0 6px 24px rgb(0 0 0 / .25);
    backdrop-filter: blur(6px);
  }
  .pill { display: flex; align-items: center; gap: 2px; max-inline-size: 100%; padding: 3px; border-radius: 999px; }
  .origin { padding: 3px 10px; font-size: 11px; border-radius: 999px; }
  .origin a { text-decoration: underline; text-underline-offset: 2px; }
  a { color: inherit; font-weight: 600; text-decoration: none; }
  a:hover { text-decoration: underline; }
  button, input { font: inherit; color: inherit; }
  button { background: transparent; border: 0; cursor: pointer; }
  :is(button, a, input):focus-visible, label:has(> input:focus-visible) { outline: 2px solid #7aa7ff; outline-offset: 1px; }
  kbd { font: inherit; font-size: 10px; opacity: .75; }
  .icon { display: inline-grid; place-items: center; min-inline-size: 26px; block-size: 26px; padding: 0 6px; border-radius: 999px; }
  .icon:hover, .summary:hover, .pager a:hover { text-decoration: none; background: rgb(255 255 255 / .1); }
  .pager { display: inline-flex; }
  .pager a { display: inline-grid; place-items: center; min-inline-size: 24px; block-size: 26px; border-radius: 999px; }
  .pager [aria-disabled] { opacity: .3; pointer-events: none; }
  .summary {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    min-inline-size: 0;
    block-size: 26px;
    padding: 0 10px;
    font-weight: 600;
    border: 1px solid rgb(255 255 255 / .18);
    border-radius: 999px;
  }
  .summary-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .search { display: inline-flex; gap: 4px; align-items: center; }

  .hint {
    position: relative;
    display: flex;
    gap: 8px;
    align-items: flex-start;
    max-inline-size: 280px;
    padding: 10px 10px 10px 12px;
    background: rgb(24 24 27);
    border: 1px solid #7aa7ff;
    border-radius: 10px;
    box-shadow: 0 6px 24px rgb(0 0 0 / .3);
  }
  .hint p { margin: 0; }
  .hint strong { display: block; margin-block-end: 2px; }
  .hint kbd { font-size: 11px; opacity: .75; }
  .hint .dismiss { flex: none; margin: -4px -4px 0 0; }
  .summary[aria-describedby] { border-color: #7aa7ff; box-shadow: 0 0 0 2px rgb(122 167 255 / .35); }
  @media (prefers-reduced-motion: no-preference) {
    .hint { animation: hint-in .3s ease-out; }
    @keyframes hint-in { from { opacity: 0; transform: translateY(6px); } }
  }

  dialog {
    position: fixed;
    inset: auto;
    inset-block-end: 56px;
    inset-inline-end: 12px;
    inline-size: min(420px, calc(100vw - 24px));
    max-inline-size: none;
    max-block-size: calc(100dvh - 80px);
    padding: 0;
    margin: 0;
    overflow: auto;
    overscroll-behavior: contain;
    background: rgb(24 24 27);
    border: 1px solid rgb(255 255 255 / .14);
    border-radius: 12px;
    box-shadow: 0 12px 40px rgb(0 0 0 / .4);
    scrollbar-color: rgb(255 255 255 / .25) transparent;
  }
  dialog::backdrop { background: transparent; }
  /* The dock and the panel sit at the page's inline end, but their contents
     stay left to right: code in RTL descriptions would scramble otherwise. */
  .dock > *, dialog > * { direction: ltr; }
  @media (max-width: 575.98px) {
    dialog { inset-inline: 0; inset-block-end: 0; inline-size: 100%; max-block-size: 85dvh; border-radius: 12px 12px 0 0; }
  }
  header, footer { display: flex; gap: 8px; align-items: center; padding: 10px 14px; }
  header { position: sticky; inset-block-start: 0; z-index: 1; background: rgb(24 24 27); border-block-end: 1px solid rgb(255 255 255 / .1); }
  h2 { flex: 1; margin: 0; font-size: 13px; }
  h3 { margin: 0 0 8px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; opacity: .6; }
  section { padding: 12px 14px; border-block-end: 1px solid rgb(255 255 255 / .08); }
  fieldset { min-inline-size: 0; padding: 0; margin: 0; border: 0; }
  .row { display: grid; grid-template-columns: 7.5em 1fr; gap: 8px; align-items: center; }
  .row + .row { margin-block-start: 6px; }
  legend { float: inline-start; padding: 0; opacity: .8; }
  legend kbd { display: block; }

  .segmented { display: inline-flex; justify-self: start; flex-wrap: wrap; border: 1px solid rgb(255 255 255 / .18); border-radius: 6px; overflow: hidden; }
  .segmented label { position: relative; padding: 3px 9px; cursor: pointer; }
  .segmented label + label { border-inline-start: 1px solid rgb(255 255 255 / .18); }
  .segmented label:has(> input:checked) { color: #111; background: #e6e6e6; }
  .segmented label:has(> input:focus-visible) { outline-offset: -2px; }
  input[type="radio"] { position: absolute; inset: 0; margin: 0; opacity: 0; pointer-events: none; }

  .swatches { display: flex; flex-wrap: wrap; gap: 6px; }
  .swatch { position: relative; display: grid; place-items: center; inline-size: 22px; block-size: 22px; cursor: pointer; border-radius: 50%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .2); }
  .swatch.default { inline-size: auto; padding: 0 8px; border-radius: 999px; }
  .swatch:has(> input:checked) { box-shadow: 0 0 0 2px rgb(24 24 27), 0 0 0 4px #e6e6e6; }
  .swatch:has(> input:focus-visible) { outline-offset: 5px; }

  .filter { inline-size: 100%; padding: 5px 8px; margin-block-end: 4px; background: rgb(255 255 255 / .06); border: 1px solid rgb(255 255 255 / .18); border-radius: 6px; }
  .filter::placeholder { color: inherit; opacity: .5; }
  .category { margin-block-start: 10px; }
  .category legend { float: none; display: flex; gap: 6px; align-items: baseline; margin-block-end: 4px; font-weight: 600; opacity: 1; }
  .category legend span { font-weight: 400; opacity: .55; }
  .config { position: relative; display: grid; gap: 2px; padding: 6px 8px; border: 1px solid transparent; border-radius: 6px; }
  .config:hover { background: rgb(255 255 255 / .05); }
  .config:has(input[type="radio"]:checked) { background: rgb(122 167 255 / .12); border-color: rgb(122 167 255 / .5); }
  .config:has(input[type="checkbox"]:checked) { border-color: rgb(122 167 255 / .5); border-style: dashed; }
  .config:has(input[type="radio"]:focus-visible) { outline: 2px solid #7aa7ff; outline-offset: 1px; }
  .config > label { display: grid; gap: 2px; cursor: pointer; }
  .config > label::after { position: absolute; inset: 0; content: ""; }
  .config-name { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 600; }
  .config-description { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; opacity: .7; }
  .config-description code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  .config-meta { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-self: start; font-size: 11px; }
  .config-meta a { font-weight: 400; color: #9ab8ff; }
  .layer { display: inline-flex; gap: 4px; align-items: center; padding: 0 6px 0 4px; cursor: pointer; border: 1px solid rgb(255 255 255 / .25); border-radius: 999px; }
  .layer:has(> input:disabled) { cursor: default; opacity: .45; }
  .layer input { margin: 0; accent-color: #7aa7ff; }
  .badge { padding: 0 6px; border: 1px solid rgb(255 255 255 / .25); border-radius: 999px; opacity: .8; }
  .note { margin: 8px 0 0; padding: 6px 8px; font-size: 11px; background: rgb(255 200 80 / .1); border-radius: 6px; }
  .empty { padding: 12px; text-align: center; opacity: .6; }
  .changes-toggle { margin-block-start: 8px; }
  .changes { margin-block-start: 8px; padding: 8px; background: rgb(255 255 255 / .04); border: 1px solid rgb(255 255 255 / .1); border-radius: 6px; }
  .changes p { margin: 0; }
  .changes h4 { display: flex; gap: 6px; align-items: baseline; margin: 10px 0 4px; font-size: 11px; font-weight: 600; }
  .changes h4 span { font-weight: 400; opacity: .55; }
  .changes ul { padding: 0; margin: 0; list-style: none; }
  .changes li { overflow-wrap: anywhere; }
  .changes li + li { margin-block-start: 2px; }
  .changes code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  .changes .place { margin-block-start: 6px; opacity: .7; }
  .changes .place + ul { padding-inline-start: 10px; }
  [hidden] { display: none !important; }

  footer { flex-wrap: wrap; }
  .action { padding: 4px 10px; font-weight: 600; border: 1px solid rgb(255 255 255 / .18); border-radius: 6px; }
  .action:hover { text-decoration: none; background: rgb(255 255 255 / .1); }
  .action[aria-pressed="true"] { color: #111; background: #e6e6e6; }
  .action kbd { margin-inline-start: 4px; }
  .source { flex-basis: 100%; font-size: 11px; font-weight: 400; opacity: .55; overflow-wrap: anywhere; }
`

const escapeHtml = value => String(value).replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`)
// READMEs write code in backticks.
const inlineCode = text => escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>')
const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1)

// `source` is `virtual:bootstrap-source`, `onSourceChange` its `onChange`.
export function mountToolbar({ source, onSourceChange, configs, swappable }) {
  const prefs = window.playgroundPrefs
  if (!prefs) {
    console.warn('[playground] playground-prefs.js is not loaded on this page; the toolbar is disabled.')
    return
  }

  const configNamed = name => configs.find(config => config.name === name)
  // The current config as a base and its layers (`square+dark-first`).
  const composition = current => parseConfig(current.config, configs)

  // Auto, Light and Dark, the custom color modes of every part of the current
  // config (configs/color-modes-custom/), and the current one if it's another,
  // set with ?theme=.
  const colorModes = current => {
    const { base, layers } = composition(current)
    return [...new Set([
      ...COLOR_MODES,
      ...[base, ...layers].flatMap(name => configNamed(name)?.colorModes ?? []),
      current.colorMode
    ])]
  }

  let render = () => {}
  let togglePanel = () => {}
  let dismissHint = () => {}
  let renderTabOrder = () => {}
  let renderBreakpoints = () => {}
  let renderInspector = () => {}
  let renderTokenEditor = () => {}
  let closePanel = () => {}

  // The tab order overlay, on the page under test only: not in the embedded
  // copies of the compare and matrix pages, nor in screenshots.
  const tabOrder = prefs.embedded ? undefined : mountTabOrder({ onChange: on => renderTabOrder(on) })
  const breakpoints = prefs.embedded ? undefined : mountBreakpointIndicator({ onChange: on => renderBreakpoints(on) })
  const inspector = prefs.embedded ? undefined : mountTokenInspector({ onChange: on => renderInspector(on) })
  // Not on the home page either, which keeps Bootstrap's defaults.
  const tokenEditor = prefs.embedded || prefs.fixed ? undefined : mountTokenEditor({ configs, swappable, onToggle: on => renderTokenEditor(on) })

  // Keyboard shortcuts work even when the toolbar is hidden or embedded, but
  // not while typing in the page (see shortcuts.js).
  document.addEventListener('keydown', event => {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || leftToPage(event)) {
      return
    }

    const current = prefs.effective()
    if (event.code === 'KeyT') {
      const modes = colorModes(current)
      render(prefs.save({ colorMode: modes[(modes.indexOf(current.colorMode) + 1) % modes.length] }))
    } else if (event.code === 'KeyD') {
      render(prefs.save({ dir: current.dir === 'rtl' ? 'ltr' : 'rtl' }))
    } else if (event.code === 'KeyP' && !prefs.embedded) {
      togglePanel()
    } else if (event.code === 'KeyO' && tabOrder) {
      tabOrder.toggle()
    } else if (event.code === 'KeyB' && breakpoints) {
      breakpoints.toggle()
    } else if (event.code === 'KeyI' && inspector) {
      inspector.toggle()
    } else if (event.code === 'KeyE' && tokenEditor) {
      // The settings panel is modal: it would leave the editor inert.
      closePanel()
      tokenEditor.toggle()
    } else {
      return
    }

    event.preventDefault()
    dismissHint()
  })

  // Keep tabs in sync.
  window.addEventListener('storage', () => {
    prefs.apply(prefs.effective())
    render(prefs.effective())
  })

  // And the page, when it saves a preference.
  window.addEventListener('playground-prefs', () => render(prefs.effective()))

  if (prefs.embedded) {
    return
  }

  const host = document.createElement('div')
  host.id = 'playground-toolbar'
  const shadow = host.attachShadow({ mode: 'open' })

  const radio = (name, value, content, { className = '', label = '', style = '' } = {}) => `
    <label${className ? ` class="${className}"` : ''}${style ? ` style="${style}"` : ''}${label ? ` title="${escapeHtml(label)}"` : ''}>
      <input type="radio" name="${name}" value="${escapeHtml(value)}"${label ? ` aria-label="${escapeHtml(label)}"` : ''}>${content}
    </label>`
  const segmented = (name, options) => options.map(([value, text]) => radio(name, value, escapeHtml(text))).join('')
  const modeOptions = modes => modes.map(mode => [mode, capitalize(mode)])
  const sourceOptions = [['src', 'Source'], ['dist', 'Dist']]
  const row = (legend, name, options, shortcut = '') => `
    <fieldset class="row">
      <legend>${legend}${shortcut ? ` <kbd>${shortcut}</kbd>` : ''}</legend>
      <div class="segmented" data-radios="${name}">${segmented(name, options)}</div>
    </fieldset>`

  const swatches = HUES.map(hue => (hue === 'default' ?
    radio('primary', hue, 'Default', { className: 'swatch default', label: 'Default primary' }) :
    radio('primary', hue, '', { className: 'swatch', label: capitalize(hue), style: `background: var(--bs-${hue}-500, #71717a)` }))).join('')

  // The working copy leads the first category, next to `default`.
  const working = {
    name: 'working', label: 'src/styles', category: 'baseline', description: 'The working copy in `src/styles/`, what pages use until a config is applied.', gaps: []
  }
  // A tokens-only config can also go on top of the base as a layer: its
  // tokens.css only (src/js/config-composition.js). `default` would add nothing.
  const layerable = ({ name, tokensOnly }) => tokensOnly && name !== 'default'
  const configRow = ({ name, label, description, gaps, tokensOnly }) => `
    <div class="config" data-config="${escapeHtml(name)}" data-search="${escapeHtml(`${name} ${label ?? ''} ${description}`.toLowerCase())}">
      <label>
        <input type="radio" name="config" value="${escapeHtml(name)}"${swappable ? '' : ' disabled'}>
        <span class="config-name">${escapeHtml(label ?? name)}</span>
        ${description ? `<span class="config-description">${inlineCode(description)}</span>` : ''}
      </label>
      ${layerable({ name, tokensOnly }) || gaps.length > 0 ?
        `
        <span class="config-meta">
          ${layerable({ name, tokensOnly }) ? '<span class="badge" title="Only changes tokens.css, so it also applies on top of the prebuilt dist">tokens only</span>' : ''}
          ${layerable({ name, tokensOnly }) ? `<label class="layer" title="Apply its tokens.css on top of the config picked above, like ?config=square+${escapeHtml(name)}"><input type="checkbox" name="layer" value="${escapeHtml(name)}" aria-label="Layer ${escapeHtml(name)} on top"${swappable ? '' : ' disabled'}>Layer</label>` : ''}
          ${gaps.map(issue => `<a href="${REPOSITORY_URL}/issues/${issue}" target="_blank" rel="noopener" title="Known gap: tracking issue #${issue}">#${issue}</a>`).join('')}
        </span>` :
        ''}
    </div>`
  const categories = groupConfigs([working, ...configs]).map(({ id, label, configs }) => `
    <fieldset class="category" data-category="${escapeHtml(id)}">
      <legend>${escapeHtml(label)} <span>${configs.filter(config => config !== working).length}</span></legend>
      ${configs.map(configRow).join('')}
    </fieldset>`).join('')

  const compareUrl = `${import.meta.env.BASE_URL}compare.html?page=${encodeURIComponent(location.pathname)}`
  const matrixUrl = `${import.meta.env.BASE_URL}matrix.html?page=${encodeURIComponent(location.pathname)}`
  const palette = mountPalette()

  // Previous and next pages in the same folder, to flip through a group.
  const { group, previous, next } = siblings(location.pathname)
  const pagerLink = (page, label, arrow) => page ?
    `<a href="${escapeHtml(page.url)}" title="${label}: ${escapeHtml(page.title)}" aria-label="${label}: ${escapeHtml(page.title)}">${arrow}</a>` :
    `<a aria-disabled="true" aria-label="${label}">${arrow}</a>`
  const pagerHtml = group ?
    `
      <span class="pager" role="group" aria-label="${escapeHtml(group.label)}">${pagerLink(previous, 'Previous', '&#x2039;')}${pagerLink(next, 'Next', '&#x203A;')}</span>` :
    ''

  // Pages adapted from elsewhere credit their source with
  // <meta name="playground-source" content="Label" data-url="…" data-license="…">.
  // The credit stays visible while the panel is closed.
  const origin = document.querySelector('meta[name="playground-source"]')
  const originHtml = origin ?
    `
      <span class="origin">Adapted from <a href="${escapeHtml(origin.dataset.url)}" target="_blank" rel="noopener">${escapeHtml(origin.content)}</a>${origin.dataset.license ? ` (${escapeHtml(origin.dataset.license)})` : ''}</span>` :
    ''

  // An issue reproduction exports itself for upstream maintainers: one HTML
  // file, or a Vite project in StackBlitz, which public/open-in-stackblitz.html
  // posts. The dev server and builds make both next to the page (see
  // `issueExports` in vite.config.js).
  const base = import.meta.env.BASE_URL
  const issue = location.pathname.startsWith(base) ?
    location.pathname.slice(base.length).match(/^issues\/([a-z0-9][a-z0-9-]*)\/(?:index\.html)?$/)?.[1] :
    undefined
  const exportHtml = issue ?
    `
        <a class="action" href="${base}issues/${issue}/export.html" download="bootstrap-repro-${issue}.html" title="This reproduction as one HTML file, with Bootstrap from jsDelivr or inlined">Export HTML</a>
        <a class="action" href="${base}open-in-stackblitz.html?issue=${issue}" target="_blank" rel="noopener" title="This reproduction as a Vite + Sass project, compiled from the same Bootstrap commit">Open in StackBlitz</a>` :
    ''

  shadow.innerHTML = `
    <style>${styles}</style>
    <div class="dock">${originHtml}
      <div class="hint" role="note" aria-labelledby="hint-title" hidden>
        <p><strong id="hint-title">Playground settings</strong><span id="hint-text">Switch the config, color mode, direction, language, primary color, font, text size and dist from here.</span> <kbd>Alt+Shift+P</kbd></p>
        <button type="button" class="icon dismiss" aria-label="Dismiss" title="Dismiss">${ICONS.close}</button>
      </div>
      <div class="pill" role="group" aria-label="Playground">
        <a class="icon" href="${import.meta.env.BASE_URL}" title="All pages" aria-label="All pages">${ICONS.home}</a>${pagerHtml}
        <button type="button" class="summary" aria-haspopup="dialog" aria-expanded="false" aria-controls="panel" aria-keyshortcuts="Alt+Shift+P" title="Playground settings (Alt+Shift+P)">
          ${ICONS.sliders}<span class="summary-text"></span>
        </button>
        <button type="button" class="icon search" title="Go to another page (${paletteShortcut})" aria-label="Go to another page, ${paletteShortcut}" aria-keyshortcuts="${paletteShortcut === '⌘K' ? 'Meta+K' : 'Control+K'}">${ICONS.search}<kbd>${paletteShortcut}</kbd></button>
      </div>
    </div>
    <dialog id="panel" aria-labelledby="panel-title">
      <header>
        <h2 id="panel-title">Playground settings</h2>
        <button type="button" class="icon close" aria-label="Close" title="Close (Esc)">${ICONS.close}</button>
      </header>
      <section aria-labelledby="panel-environment">
        <h3 id="panel-environment">Environment</h3>
        ${row('Color mode', 'colorMode', [], 'Alt+Shift+T')}
        ${row('Direction', 'dir', [['ltr', 'LTR'], ['rtl', 'RTL']], 'Alt+Shift+D')}
        <fieldset class="row">
          <legend>Language</legend>
          <div class="segmented" data-radios="lang">${LANGUAGE_OPTIONS.map(([value, text, name]) => radio('lang', value, escapeHtml(text), { label: name })).join('')}</div>
        </fieldset>
        ${row('CSS', 'css', sourceOptions)}
        ${row('JavaScript', 'js', sourceOptions)}
      </section>
      <section aria-labelledby="panel-theme">
        <h3 id="panel-theme">Theme</h3>
        <fieldset class="row">
          <legend>Primary</legend>
          <div class="swatches">${swatches}</div>
        </fieldset>
        ${row('Font', 'font', FONT_OPTIONS)}
        <button type="button" class="action token-editor" aria-pressed="false" aria-keyshortcuts="Alt+Shift+E" title="Edit the root tokens of this page live, and export them (Alt+Shift+E)"${tokenEditor ? '' : ' hidden'}>Edit tokens <kbd>Alt+Shift+E</kbd></button>
      </section>
      <section aria-labelledby="panel-display">
        <h3 id="panel-display">Display</h3>
        ${row('Text size', 'fontSize', FONT_SIZES.map(size => [size, `${size}%`]))}
        ${row('Zoom', 'zoom', ZOOMS.map(zoom => [zoom, `${zoom}%`]))}
        <p class="note">Text size sets the root font size, so every <code>rem</code> follows it; <code>62.5%</code> only shrinks the text, unlike the <code>root-62-5</code> config, which rescales the tokens. Zoom is CSS <code>zoom</code> on the page, not the browser's: the viewport keeps its width, so media and container queries don't react.</p>
      </section>
      <section aria-labelledby="panel-inspect">
        <h3 id="panel-inspect">Inspect</h3>
        <button type="button" class="action tab-order" aria-pressed="false" aria-keyshortcuts="Alt+Shift+O" title="Number every tab stop in the order Tab visits them (Alt+Shift+O)">Show tab order <kbd>Alt+Shift+O</kbd></button>
        <button type="button" class="action breakpoints" aria-pressed="false" aria-keyshortcuts="Alt+Shift+B" title="Show the active breakpoint and the viewport width (Alt+Shift+B)">Show breakpoint <kbd>Alt+Shift+B</kbd></button>
        <button type="button" class="action token-inspector" aria-pressed="false" aria-keyshortcuts="Alt+Shift+I" title="Click an element to see the tokens that style it and their values (Alt+Shift+I)">Inspect tokens <kbd>Alt+Shift+I</kbd></button>
      </section>
      <section aria-labelledby="panel-config">
        <h3 id="panel-config">Config</h3>
        <input type="search" class="filter" placeholder="Filter ${configs.length} configs…" aria-label="Filter configs" autocomplete="off" spellcheck="false">
        <p class="note" data-note="swappable"${swappable ? ' hidden' : ''}>This page compiles its own styles, like an issue reproduction: configs don't apply here.</p>
        <p class="note" data-note="dist" hidden>With the CSS from dist, only this config's <code>tokens.css</code> applies: its Sass options can't.</p>
        <button type="button" class="action changes-toggle" aria-expanded="false" aria-controls="config-changes" title="The tokens this config changes compared with default" hidden>What <span class="changes-name"></span> changes</button>
        <div class="changes" id="config-changes" hidden>
          <p class="changes-status" role="status"></p>
          <div class="changes-list"></div>
        </div>
        ${categories}
        <p class="empty" hidden>No matching config</p>
      </section>
      <footer>
        <button type="button" class="action copy">Copy link</button>
        <a class="action" href="${compareUrl}">Compare</a>
        <a class="action" href="${matrixUrl}">Matrix</a>${exportHtml}
        <button type="button" class="action reset" title="Back to Bootstrap's defaults">Reset</button>
        <a class="source"></a>
      </footer>
    </dialog>`

  const panel = shadow.querySelector('dialog')
  closePanel = () => panel.close()
  const changesToggle = shadow.querySelector('.changes-toggle')
  const changesBox = shadow.querySelector('#config-changes')
  const changesStatus = shadow.querySelector('.changes-status')
  const changesList = shadow.querySelector('.changes-list')
  const summary = shadow.querySelector('.summary')
  const summaryText = shadow.querySelector('.summary-text')
  const modeGroup = shadow.querySelector('[data-radios="colorMode"]')
  const filter = shadow.querySelector('.filter')
  const copy = shadow.querySelector('.copy')
  const tabOrderButton = shadow.querySelector('.tab-order')
  renderTabOrder = on => tabOrderButton.setAttribute('aria-pressed', String(on))
  renderTabOrder(tabOrder.on)
  const breakpointsButton = shadow.querySelector('.breakpoints')
  renderBreakpoints = on => breakpointsButton.setAttribute('aria-pressed', String(on))
  renderBreakpoints(breakpoints.on)
  const inspectorButton = shadow.querySelector('.token-inspector')
  renderInspector = on => inspectorButton.setAttribute('aria-pressed', String(on))
  renderInspector(inspector.on)
  const tokenEditorButton = shadow.querySelector('.token-editor')
  renderTokenEditor = on => tokenEditorButton.setAttribute('aria-pressed', String(on))
  renderTokenEditor(tokenEditor?.on ?? false)

  // Where Bootstrap comes from, linked to its commit or branch on GitHub.
  // A local checkout's label follows its branch and dirty state in dev.
  const sourceLink = shadow.querySelector('.source')
  const renderSource = ({ label, path, url }) => {
    sourceLink.textContent = label
    sourceLink.title = `Bootstrap source: ${path}`
    if (url) {
      sourceLink.href = url
      sourceLink.rel = 'noopener'
    } else {
      sourceLink.removeAttribute('href')
      sourceLink.removeAttribute('rel')
    }
  }

  renderSource(source)
  onSourceChange?.(renderSource)

  // What the current config changes compared with `default`: its tokens,
  // global ones first, then per selector. The dev server computes the list on
  // request and builds write it next to each config (`configChangesData` in
  // vite.config.js); it loads when the list opens, and again when the config
  // or the CSS source changes while it's open.
  let shownChanges = ''
  const changesUrl = name => `${base}${name === 'working' ? 'src/styles' : `configs/${encodeURIComponent(name)}`}/changes.json`
  const code = text => `<code>${escapeHtml(text)}</code>`
  const tokenLine = ({ kind, name, value, from, to }) => ({
    changed: `${code(name)}: ${code(from)} → ${code(to)}`,
    added: `${code(name)} added: ${code(value)}`,
    removed: `${code(name)} removed (was ${code(value)})`
  })[kind]
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

  const renderChangesList = (name, dist, { tokens, rules }, layers) => {
    const entries = ['changed', 'added', 'removed'].flatMap(kind => tokens[kind].map(entry => ({ ...entry, kind })))
    const line = entry => `<li>${tokenLine(entry)}</li>`
    const isGlobal = entry => entry.selector === ':root' && !entry.context
    const global = entries.filter(isGlobal)
    const local = entries.filter(entry => !isGlobal(entry))
    const places = new Map()
    for (const entry of local) {
      const place = [entry.context, entry.selector].filter(Boolean).join(' > ')
      places.set(place, [...(places.get(place) ?? []), entry])
    }

    // `29 tokens changed`, or `191 tokens: 180 changed, 11 added`.
    const kinds = ['changed', 'added', 'removed'].filter(kind => tokens[kind].length > 0)
    const counts = kinds.length === 1 ? `${plural(entries.length, 'token')} ${kinds[0]}` : `${plural(entries.length, 'token')}: ${kinds.map(kind => `${tokens[kind].length} ${kind}`).join(', ')}`
    const ruleCount = rules ? rules.added + rules.removed + rules.changed : 0
    const command = code(`npm run diff-config -- ${name}`)
    changesStatus.innerHTML = [
      dist ? 'With the CSS from dist, only <code>tokens.css</code> applies. ' : '',
      entries.length ? `Compared with <code>default</code>, ${counts}.` : 'Compared with <code>default</code>, no token changes.',
      ruleCount ? ` ${plural(ruleCount, 'rule')} differ too: ${command} lists them.` : '',
      layers.length ? ` Not counted: the tokens.css of ${layers.map(code).join(', ')} on top.` : ''
    ].join('')
    changesList.innerHTML = [
      global.length ? `<h4>Global <span>${global.length}</span></h4><ul>${global.map(line).join('')}</ul>` : '',
      local.length ? `<h4>Per selector <span>${local.length}</span></h4>${[...places].map(([place, list]) => `<p class="place">${code(place)}</p><ul>${list.map(line).join('')}</ul>`).join('')}` : ''
    ].join('')
  }

  const renderChanges = current => {
    const { base: name, layers } = composition(current)
    const dist = current.css === 'dist'
    changesToggle.hidden = !swappable || name === 'default'
    changesToggle.querySelector('.changes-name').textContent = name === 'working' ? 'src/styles' : name
    const open = !changesToggle.hidden && changesToggle.getAttribute('aria-expanded') === 'true'
    changesBox.hidden = !open
    const key = `${name}|${dist}|${layers.join('+')}`
    if (!open) {
      // Load it again next time: the working copy may change meanwhile.
      shownChanges = ''
      return
    }

    if (shownChanges === key) {
      return
    }

    shownChanges = key
    changesStatus.textContent = 'Loading…'
    changesList.replaceChildren()
    fetch(changesUrl(name))
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`${response.status} ${response.statusText}`))))
      .then(changes => {
        if (shownChanges === key) {
          renderChangesList(name, dist, dist ? changes.dist : changes, layers)
        }
      }, error => {
        if (shownChanges === key) {
          changesStatus.textContent = `Couldn't load what this config changes: ${error.message}`
          shownChanges = ''
        }
      })
  }

  // What the pill shows, like `shadcn · dark · RTL · dist · 3 edits`. Edited
  // tokens make the page another config, which screenshots and reports start from.
  const describe = current => {
    const edits = prefs.embedded ? 0 : Object.keys(prefs.readEdits(prefs.editKey(current)).tokens).length
    const config = swappable ? describeConfig(composition(current), 'src/styles') : 'own styles'
    const dist = current.css === 'dist' && current.js === 'dist' ? 'dist' : current.css === 'dist' ? 'CSS dist' : current.js === 'dist' ? 'JS dist' : ''
    return [
      config,
      current.colorMode !== 'auto' && current.colorMode,
      current.dir === 'rtl' && 'RTL',
      current.lang !== 'auto' && `lang ${current.lang}`,
      current.primary !== 'default' && current.primary,
      current.font !== 'default' && FONT_OPTIONS.find(([value]) => value === current.font)?.[1],
      current.fontSize !== '100' && `${current.fontSize}% text`,
      current.zoom !== '100' && `${current.zoom}% zoom`,
      dist,
      edits > 0 && plural(edits, 'edit')
    ].filter(Boolean).join(' · ')
  }

  // The current view as a link, with only what differs from the defaults.
  const shareUrl = current => {
    const url = new URL(location.href)
    for (const [param, key] of Object.entries(prefs.URL_PARAMS)) {
      if (current[key] === prefs.DEFAULTS[key]) {
        url.searchParams.delete(param)
      } else {
        url.searchParams.set(param, current[key])
      }
    }

    return url.href
  }

  // Loaded JavaScript can't be swapped: reload when its source changes.
  const saveAndReload = (before, next) => {
    if (next.js !== before.js) {
      location.reload()
    }

    return next
  }

  render = current => {
    // The config's own color modes come and go with the config.
    const modes = colorModes(current)
    if (modeGroup.dataset.modes !== modes.join(',')) {
      modeGroup.innerHTML = segmented('colorMode', modeOptions(modes))
      modeGroup.dataset.modes = modes.join(',')
    }

    const { base, layers } = composition(current)
    const values = { ...current, config: base }
    for (const input of shadow.querySelectorAll('input[type="radio"]')) {
      input.checked = values[input.name] === input.value
    }

    // A base with another custom property prefix takes no layer, and a config
    // can't be both the base and a layer.
    const takesLayers = (configNamed(base)?.prefix ?? 'bs-') === 'bs-'
    for (const input of shadow.querySelectorAll('input[name="layer"]')) {
      input.checked = layers.includes(input.value)
      input.disabled = !swappable || !takesLayers || input.value === base
    }

    const text = describe(current)
    summaryText.textContent = text
    summary.setAttribute('aria-label', `Playground settings: ${text}`)
    shadow.querySelector('[data-note="dist"]').hidden = !(swappable && current.css === 'dist' && configNamed(base) && !configNamed(base).tokensOnly)
    renderChanges(current)
  }

  const applyFilter = () => {
    const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean)
    let found = 0
    for (const category of shadow.querySelectorAll('.category')) {
      const label = category.querySelector('legend').textContent.toLowerCase()
      let visible = 0
      for (const item of category.querySelectorAll('.config')) {
        const match = words.every(word => item.dataset.search.includes(word) || label.includes(word))
        item.hidden = !match
        visible += match
      }

      category.hidden = visible === 0
      found += visible
    }

    shadow.querySelector('.empty').hidden = found > 0
  }

  const remember = open => {
    try {
      sessionStorage.setItem(OPEN_KEY, open ? '1' : '')
    } catch {}
  }

  const hint = shadow.querySelector('.hint')
  dismissHint = () => {
    if (hint.hidden) {
      return
    }

    hint.hidden = true
    summary.removeAttribute('aria-describedby')
    try {
      localStorage.setItem(HINT_KEY, 'seen')
    } catch {}
  }

  const openPanel = () => {
    dismissHint()
    if (panel.open) {
      return
    }

    panel.showModal()
    summary.setAttribute('aria-expanded', 'true')
    remember(true)
    // Start on the current choice rather than at the top of the list.
    shadow.querySelector('input[name="config"]:checked')?.closest('.config')?.scrollIntoView({ block: 'nearest' })
  }

  togglePanel = () => (panel.open ? panel.close() : openPanel())

  panel.addEventListener('close', () => {
    summary.setAttribute('aria-expanded', 'false')
    remember(false)
  })

  // A click on the backdrop reaches the dialog itself.
  panel.addEventListener('click', event => {
    if (event.target === panel) {
      panel.close()
    }
  })

  shadow.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) {
      return
    }

    if (button === breakpointsButton) {
      breakpoints.toggle()
    } else if (button === changesToggle) {
      changesToggle.setAttribute('aria-expanded', String(changesToggle.getAttribute('aria-expanded') !== 'true'))
      renderChanges(prefs.effective())
    } else if (button === summary) {
      openPanel()
    } else if (button.classList.contains('close')) {
      panel.close()
    } else if (button.classList.contains('dismiss')) {
      dismissHint()
    } else if (button.classList.contains('search')) {
      palette.open()
    } else if (button === tokenEditorButton) {
      panel.close()
      tokenEditor.toggle()
    } else if (button === tabOrderButton) {
      tabOrder.toggle()
    } else if (button === inspectorButton) {
      // Close the panel, so the next click lands on the page.
      inspector.toggle()
      if (inspector.on) {
        panel.close()
      }
    } else if (button === copy) {
      navigator.clipboard.writeText(shareUrl(prefs.effective())).then(() => 'Copied', () => 'Copy failed').then(text => {
        copy.textContent = text
        setTimeout(() => {
          copy.textContent = 'Copy link'
        }, 1500)
      })
    } else if (button.classList.contains('reset')) {
      filter.value = ''
      applyFilter()
      render(saveAndReload(prefs.effective(), prefs.reset()))
    }
  })

  shadow.addEventListener('change', event => {
    const { name, value } = event.target
    if (event.target.type === 'radio' && name === 'config') {
      // A new base keeps the layers it can take.
      const { layers } = composition(prefs.effective())
      render(prefs.save({ config: parseConfig(joinConfig(value, layers), configs).value }))
    } else if (event.target.type === 'radio') {
      render(saveAndReload(prefs.effective(), prefs.save({ [name]: value })))
    } else if (name === 'layer') {
      const { base, layers } = composition(prefs.effective())
      const next = event.target.checked ? [...layers, value] : layers.filter(layer => layer !== value)
      render(prefs.save({ config: joinConfig(base, next) }))
    }
  })

  filter.addEventListener('input', applyFilter)
  filter.addEventListener('keydown', event => {
    // Escape clears the filter first, then closes the panel.
    if (event.key === 'Escape' && filter.value) {
      event.preventDefault()
      filter.value = ''
      applyFilter()
    }
  })

  render(prefs.effective())
  document.body.append(host)

  let open = false
  try {
    open = sessionStorage.getItem(OPEN_KEY) === '1'
  } catch {}

  if (open) {
    openPanel()
    return
  }

  let seen = true
  try {
    seen = localStorage.getItem(HINT_KEY) === 'seen'
  } catch {}

  if (!seen && !navigator.webdriver) {
    hint.hidden = false
    summary.setAttribute('aria-describedby', 'hint-text')
  }
}
