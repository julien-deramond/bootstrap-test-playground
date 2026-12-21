// Applies the playground preferences (color mode, direction, primary hue,
// styles config and Bootstrap source) before first paint. Every page's <head>
// loads it first, as a classic script that vite.config.js inlines (see #240).
// The toolbar in src/js/toolbar.js drives it.
//
// Saved preferences live in localStorage. URL parameters override them for the
// current view only, without saving: ?theme=dark&dir=rtl&lang=ar&primary=teal&font=inter&config=name
//
// `lang` sets `lang` on <html>. `auto`, the default, follows the direction the
// way Bootstrap's RTL docs do: `ar` in RTL, and the page's own `lang` back in
// LTR. Any other language tag (`en`, `ar`, `he`, `ja`, `th`, or `?lang=fr`) is
// set as is; a value that isn't a language tag counts as `auto`.
//
// `fs` sets the root font size as a percentage of the browser's (100, 125, 150,
// 200 or 62.5), on <html>, so every `rem` follows it: ?fs=200 is what a user
// who doubled their default text size sees. `zoom` (100, 125, 150 or 200) is
// CSS `zoom` on <body>, a stand-in for browser zoom: it doesn't change the
// viewport's width, so media and container queries don't react to it.
// A value outside those lists is ignored. The toolbar stays at its size.
//
// `css` and `js` pick where Bootstrap comes from: `src`, compiled from its Sass
// and TypeScript (the default), or `dist`, the files the package ships
// (dist/css/bootstrap.css, js/dist/), built from the same source by
// scripts/lib/dist.mjs. ?css=dist&js=dist tests what users get.
//
// Token edits made in the token editor (src/js/token-editor.js) live in their
// own localStorage entry, per what styles the page: the config's name or
// composition (`square+dark-first`), `working` for src/styles/, or `issue:<name>` on a reproduction, which
// compiles its own styles. They are stored unprefixed, with the prefix the
// editor detected on that config, and applied here as inline custom
// properties on <html>, after the primary hue, so they win over it and are
// there before first paint. Embedded and chromeless views don't apply them.
//
// Component token edits, made on the rule that declares them (`.btn, .btn-link,
// …`), are stored in the same entry as `rules: [{ selector, conditions, tokens,
// from? }]` and written to a `<style id="playground-token-edits">` as
// `@layer custom { … }`, the convention of src/styles/tokens.css. Layer order
// is set by the first time a name appears, and this style is created before
// Bootstrap's stylesheets: alone, `custom` would become the first layer, the
// weakest. So the style starts with the page's layer order, read by the
// editor from the loaded CSS and stored with the edits like the prefix, or
// Bootstrap's own statement when there's none.
// It's also kept last in <head>, so it wins over a config's own
// `@layer custom` rules of the same specificity.
//
// A page marked `<html data-playground-fixed>`, like the home page, keeps
// Bootstrap's defaults: none of the preferences apply to it, but it can still
// read and save them for the example pages.
//
// View flags, for screenshots and embeds:
// - `embed` hides the toolbar, as used by /compare.html
// - `chrome=0` also hides the page's own playground UI, marked with
//   `data-playground-chrome` (kitchen sink header, navigation, headings)
// - `frame=0` removes the kitchen sink's `.bd-example` frame
// - `section=<id>` shows one kitchen sink example only
// - `freeze` makes the page render the same way every time: no animations,
//   transitions or caret, carousels don't autoplay, a fixed date and a seeded
//   Math.random
// - `pseudo=ar` turns the kitchen sink's text into Arabic placeholder words,
//   see src/js/pseudo.js
(() => {
  const STORAGE_KEY = 'bootstrap-playground'
  const DEFAULTS = {
    colorMode: 'auto', dir: 'ltr', lang: 'auto', primary: 'default', font: 'default', fontSize: '100', zoom: '100', config: 'working', css: 'src', js: 'src'
  }
  const URL_PARAMS = {
    theme: 'colorMode', dir: 'dir', lang: 'lang', primary: 'primary', font: 'font', fs: 'fontSize', zoom: 'zoom', config: 'config', css: 'css', js: 'js'
  }
  const TOKENS_KEY = 'bootstrap-playground-tokens'
  const FONT_SIZES = new Set(['100', '125', '150', '200', '62.5'])
  const ZOOMS = new Set(['100', '125', '150', '200'])

  const params = new URLSearchParams(location.search)
  const overrides = {}
  for (const [param, key] of Object.entries(URL_PARAMS)) {
    if (params.has(param)) {
      overrides[key] = params.get(param)
    }
  }

  const chromeless = params.get('chrome') === '0'
  const embedded = chromeless || params.has('embed')

  // Sub-keys of a `$theme-colors` entry, mapped like Bootstrap's own
  // `primary`. The token editor's "Remint from a hue" asks for them unprefixed.
  const themeTokens = (hue, prefix = 'bs-') => ({
    base: `var(--${prefix}${hue}-500)`,
    fg: `light-dark(var(--${prefix}${hue}-600), var(--${prefix}${hue}-400))`,
    'fg-emphasis': `light-dark(var(--${prefix}${hue}-800), var(--${prefix}${hue}-200))`,
    bg: `var(--${prefix}${hue}-500)`,
    'bg-subtle': `light-dark(var(--${prefix}${hue}-100), var(--${prefix}${hue}-900))`,
    'bg-muted': `light-dark(var(--${prefix}${hue}-200), var(--${prefix}${hue}-800))`,
    border: `light-dark(var(--${prefix}${hue}-300), var(--${prefix}${hue}-600))`,
    'focus-ring': `light-dark(color-mix(in oklch, var(--${prefix}${hue}-500) 50%, var(--${prefix}bg-body)), color-mix(in oklch, var(--${prefix}${hue}-500) 75%, var(--${prefix}bg-body)))`,
    contrast: `var(--${prefix}white)`
  })

  // The toolbar's Font switch: the stack set on `--bs-body-font-family`, and
  // `fonts.css` (public/fonts/) holding the @font-face rules the web fonts need.
  const FONTS = {
    'system-ui': 'system-ui, sans-serif',
    'noto-serif': '"Noto Serif", Georgia, serif',
    inter: 'Inter, system-ui, sans-serif',
    'roboto-condensed': '"Roboto Condensed", system-ui, sans-serif',
    'noto-sans-arabic': '"Noto Sans Arabic", system-ui, sans-serif',
    'noto-sans-jp': '"Noto Sans JP", system-ui, sans-serif'
  }

  const read = () => {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) }
    } catch {
      return { ...DEFAULTS }
    }
  }

  // A font size or zoom that isn't a preset falls back to the default.
  const effective = () => {
    const prefs = { ...read(), ...overrides }
    return {
      ...prefs,
      fontSize: FONT_SIZES.has(String(prefs.fontSize)) ? String(prefs.fontSize) : DEFAULTS.fontSize,
      zoom: ZOOMS.has(String(prefs.zoom)) ? String(prefs.zoom) : DEFAULTS.zoom
    }
  }

  const fixed = document.documentElement.hasAttribute('data-playground-fixed')

  // The page's own language, which apply() overwrites: `auto` brings it back in LTR.
  const pageLang = document.documentElement.getAttribute('lang')
  const LANG_TAG = /^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i
  const langFor = prefs => {
    if (prefs.lang !== 'auto' && LANG_TAG.test(prefs.lang)) {
      return prefs.lang
    }

    return prefs.dir === 'rtl' ? 'ar' : pageLang
  }

  // What styles the page, for the token edits: a reproduction's own folder,
  // or the config (`working` for src/styles/).
  const base = window.playgroundBase ?? '/'
  const issue = location.pathname.startsWith(base) ?
    location.pathname.slice(base.length).match(/^issues\/([a-z0-9][a-z0-9-]*)\//)?.[1] :
    undefined
  // A composition is one key however its URL spells it: `square+dark-first`
  // and `square dark-first` (a decoded `+`, see src/js/config-composition.js).
  const editKey = prefs => (issue ? `issue:${issue}` : String(prefs.config).split(/[\s+]+/).filter(Boolean).join('+'))

  const readAllEdits = () => {
    try {
      return JSON.parse(localStorage.getItem(TOKENS_KEY)) ?? {}
    } catch {
      return {}
    }
  }

  // `{ prefix, tokens: { 'radius-5': '0' }, rules: [{ selector, conditions,
  // tokens, from? }], layers }` for the page as it is now. `layers` is the
  // layer statement of the stylesheets the edits were made on.
  const readEdits = (key = editKey(effective())) => {
    const entry = readAllEdits()[key]
    return {
      prefix: entry?.prefix ?? 'bs-',
      tokens: { ...entry?.tokens },
      rules: Array.isArray(entry?.rules) ? entry.rules.map(rule => ({ ...rule, conditions: [...(rule.conditions ?? [])], tokens: { ...rule.tokens } })) : [],
      layers: entry?.layers ?? null
    }
  }

  // How many tokens an entry edits, root and component ones, for the pill.
  const countEdits = ({ tokens, rules }) => Object.keys(tokens).length + rules.reduce((sum, rule) => sum + Object.keys(rule.tokens).length, 0)

  const LAYER_STATEMENT = '@layer colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities;'
  const editsStyle = document.createElement('style')
  editsStyle.id = 'playground-token-edits'

  // Keeps the edits' style last in <head>, past the stylesheets a config
  // switch or Vite adds.
  const keepLast = () => {
    if (editsStyle.textContent && document.head.lastElementChild !== editsStyle) {
      document.head.append(editsStyle)
    }
  }

  new MutationObserver(keepLast).observe(document.head, { childList: true })
  document.addEventListener('DOMContentLoaded', keepLast)

  // The component edits as CSS, with the page's prefix.
  const editsCss = ({ rules, layers }, prefix) => {
    const blocks = rules.filter(rule => Object.keys(rule.tokens).length > 0).map(rule => {
      const lines = Object.entries(rule.tokens).map(([name, value]) => `--${prefix}${name}: ${prefix ? value.replace(/var\(\s*--/g, `var(--${prefix}`) : value};`)
      return rule.conditions.reduceRight((css, condition) => `${condition} { ${css} }`, `${rule.selector} { ${lines.join(' ')} }`)
    })
    return blocks.length > 0 ? `${layers || LAYER_STATEMENT}\n@layer custom {\n${blocks.join('\n')}\n}` : ''
  }

  // Inline custom properties set by the last apply(), removed by the next one.
  let appliedEdits = []

  // Swapping the stylesheets needs the list of configs and the dist stylesheet's
  // URL, which only the module script (src/js/configs.js) has. It registers
  // itself here, and gets the whole preferences (`config` and `css`).
  let configHandler = null

  const zoomStyle = document.createElement('style')
  zoomStyle.id = 'playground-zoom'
  document.head.append(zoomStyle)

  const apply = prefs => {
    if (fixed) {
      return
    }

    const html = document.documentElement

    for (const property of appliedEdits) {
      html.style.removeProperty(property)
    }

    appliedEdits = []

    if (prefs.colorMode === 'auto') {
      html.removeAttribute('data-bs-theme')
    } else {
      html.setAttribute('data-bs-theme', prefs.colorMode)
    }

    html.setAttribute('dir', prefs.dir)

    const lang = langFor(prefs)
    if (lang) {
      html.setAttribute('lang', lang)
    } else {
      html.removeAttribute('lang')
    }

    for (const key of Object.keys(themeTokens('blue'))) {
      html.style.removeProperty(`--bs-primary-${key}`)
    }

    if (prefs.primary !== 'default') {
      for (const [key, value] of Object.entries(themeTokens(prefs.primary))) {
        html.style.setProperty(`--bs-primary-${key}`, value)
      }
    }

    html.style.removeProperty('--bs-body-font-family')

    if (prefs.font in FONTS) {
      html.style.setProperty('--bs-body-font-family', FONTS[prefs.font])
      if (!document.getElementById('playground-fonts')) {
        const link = document.createElement('link')
        link.id = 'playground-fonts'
        link.rel = 'stylesheet'
        link.href = `${window.playgroundBase ?? '/'}fonts/fonts.css`
        document.head.append(link)
      }
    }

    if (prefs.fontSize === DEFAULTS.fontSize) {
      html.style.removeProperty('font-size')
    } else {
      html.style.setProperty('font-size', `${prefs.fontSize}%`)
    }

    // The page's own overlays and the toolbar are not zoomed: `zoom` on
    // <body> would scale them too, and a fixed pill would leave the screen.
    // Their host takes the inverse zoom, which cancels it.
    const zoom = Number(prefs.zoom) / 100
    zoomStyle.textContent = zoom === 1 ?
      '' :
      `body { zoom: ${zoom}; }\n:is(#playground-toolbar, #playground-palette, #playground-breakpoints, #playground-token-inspector, #playground-token-editor) { zoom: ${1 / zoom}; }`

    // Token edits, after the hue so they win over it. Names and the var()
    // references in values take the page's prefix; the dist stylesheet keeps `--bs-`.
    // Component edits go in their own style, in `@layer custom`.
    editsStyle.textContent = ''
    if (!embedded) {
      const edits = readEdits(editKey(prefs))
      const prefix = prefs.css === 'dist' ? 'bs-' : edits.prefix
      for (const [name, value] of Object.entries(edits.tokens)) {
        const property = `--${prefix}${name}`
        html.style.setProperty(property, prefix ? value.replace(/var\(\s*--/g, `var(--${prefix}`) : value)
        appliedEdits.push(property)
      }

      editsStyle.textContent = editsCss(edits, prefix)
    }

    if (editsStyle.textContent && !editsStyle.isConnected) {
      document.head.append(editsStyle)
    } else if (!editsStyle.textContent) {
      editsStyle.remove()
    }

    keepLast()

    configHandler?.(prefs)
  }

  // Saving a key drops its URL override, so the toolbar always wins.
  const save = changes => {
    const prefs = { ...read(), ...changes }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    } catch {}

    const url = new URL(location.href)
    for (const [param, key] of Object.entries(URL_PARAMS)) {
      if (key in changes) {
        delete overrides[key]
        url.searchParams.delete(param)
      }
    }

    history.replaceState(history.state, '', url)
    apply(effective())
    // The toolbar and the home page's configs follow saves made by the other.
    window.dispatchEvent(new Event('playground-prefs'))
    return effective()
  }

  // Saves the token edits of the page as it is now (see readEdits). A rule
  // with no tokens left is dropped, and no tokens left removes the entry.
  const saveEdits = ({
    prefix, tokens, rules = [], layers = null
  }, key = editKey(effective())) => {
    const all = readAllEdits()
    const kept = rules.filter(rule => Object.keys(rule.tokens).length > 0)
    if (Object.keys(tokens).length > 0 || kept.length > 0) {
      all[key] = kept.length > 0 ? {
        prefix, tokens, rules: kept, layers
      } : { prefix, tokens }
    } else {
      delete all[key]
    }

    try {
      localStorage.setItem(TOKENS_KEY, JSON.stringify(all))
    } catch {}

    apply(effective())
    window.dispatchEvent(new Event('playground-prefs'))
  }

  // Back to Bootstrap's defaults, the current page's token edits included.
  const reset = () => {
    saveEdits({ prefix: 'bs-', tokens: {} })
    return save({ ...DEFAULTS })
  }

  const setConfigHandler = handler => {
    configHandler = handler
    handler(effective())
  }

  const addStyle = (id, css) => {
    const style = document.createElement('style')
    style.id = id
    style.textContent = css
    document.head.append(style)
    return style
  }

  // Hide the page until a non-default config's stylesheets, or the dist
  // stylesheet, are swapped in, so it doesn't flash with the working styles
  // first. Failsafe after 3 seconds.
  if (!fixed && (effective().config !== 'working' || effective().css === 'dist')) {
    const style = addStyle('playground-config-pending', 'html { visibility: hidden !important; }')
    setTimeout(() => style.remove(), 3000)
  }

  const frozen = params.has('freeze') && !['0', 'false'].includes(params.get('freeze'))
  const section = params.get('section')

  // Unlayered, so these win over the pages' `@layer custom` rules.
  const viewRules = []
  if (chromeless) {
    viewRules.push('[data-playground-chrome] { display: none !important; }')
  }

  if (params.get('frame') === '0') {
    viewRules.push('.bd-example { --bd-example-padding: 0px; background-color: transparent; border: 0; border-radius: 0; }')
  }

  if (section) {
    viewRules.push(`.bd-kitchen-sink-section:not([aria-labelledby="${CSS.escape(section)}"]) { display: none !important; }`)
  }

  if (frozen) {
    viewRules.push(
      'html { scroll-behavior: auto !important; }',
      '*, ::before, ::after { animation: none !important; transition: none !important; caret-color: transparent !important; }'
    )

    // A fixed "today" (the datepicker's month, relative dates) that still
    // ticks, so code measuring elapsed time keeps working. Noon UTC is the
    // same calendar day in nearly every time zone.
    const RealDate = Date
    const start = RealDate.UTC(2026, 0, 15, 12)
    const now = () => start + Math.floor(performance.now())
    window.Date = new Proxy(RealDate, {
      construct: (target, args, newTarget) => Reflect.construct(target, args.length > 0 ? args : [now()], newTarget),
      apply: () => new RealDate(now()).toString(),
      get: (target, key, receiver) => (key === 'now' ? now : Reflect.get(target, key, receiver))
    })

    // Seeded Math.random (mulberry32), for generated ids and demo data.
    let seed = 0x2F6B_3A91
    Math.random = () => {
      seed = (seed + 0x6D2B_79F5) | 0
      let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
    }
  }

  if (viewRules.length > 0) {
    addStyle('playground-view', viewRules.join('\n'))
  }

  window.playgroundPrefs = {
    DEFAULTS,
    URL_PARAMS,
    FONTS,
    embedded,
    fixed,
    frozen,
    read,
    effective,
    save,
    reset,
    apply,
    setConfigHandler,
    themeTokens,
    editKey,
    readEdits,
    saveEdits,
    countEdits
  }

  apply(effective())
})()
