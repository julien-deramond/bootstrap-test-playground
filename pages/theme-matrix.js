// pages/theme-matrix.html: every component under every theme color of the
// config, with no theme and under `.theme-reset`, then the nesting cases.
//
// The columns come from the compiled CSS (src/js/theme-colors.js), the
// partials that read a theme token from the Sass sources
// (`virtual:theme-partials`, see vite.config.js). Each row's verdict is
// measured: the colors of its marked elements in each themed cell against the
// "No theme" cell. The reset cell sits in a `.theme-<color>` container and must
// match the "No theme" cell, since `.theme-reset` sets every `--theme-*` token
// back to `initial`.
//
// The results go on `window.playgroundThemeMatrix` for
// tests/smoke/theme-matrix.spec.js.
import partials from 'virtual:theme-partials'
import { themeColors } from '/src/js/theme-colors.js'

const html = document.documentElement

// One row per component variant: `partial` is the Sass partial that styles
// it (as scripts/audit-themes.mjs names them), `markup` its canonical v6
// markup. The measured elements are the ones marked `data-pg-measure`, or
// the markup's first element too unless `measureOnly`. `pseudo` measures a
// pseudo-element of each as well, `props` adds component tokens (without the
// prefix) for colors drawn where the page can't read them (the range's thumb),
// and `focus` measures the element focused, for a style that only applies then.
const ROWS = [
  { name: 'alert', partial: 'alert', markup: '<div class="alert mb-0">Alert</div>' },
  { name: 'badge', partial: 'badge', markup: '<span class="badge">Badge</span>' },
  { name: 'badge-subtle', partial: 'badge', markup: '<span class="badge badge-subtle">Subtle</span>' },
  { name: 'badge-outline', partial: 'badge', markup: '<span class="badge badge-outline">Outline</span>' },
  { name: 'btn-solid', partial: 'buttons/button', markup: '<button type="button" class="btn-solid">Solid</button>' },
  { name: 'btn-outline', partial: 'buttons/button', markup: '<button type="button" class="btn-outline">Outline</button>' },
  { name: 'btn-subtle', partial: 'buttons/button', markup: '<button type="button" class="btn-subtle">Subtle</button>' },
  { name: 'btn-text', partial: 'buttons/button', markup: '<button type="button" class="btn-text">Text</button>' },
  { name: 'btn btn-link', partial: 'buttons/button', markup: '<button type="button" class="btn btn-link">Link</button>' },
  {
    name: 'btn-check',
    partial: 'buttons/button',
    markup: '<label class="d-inline-block"><input type="checkbox" class="btn-check" checked aria-label="Checked"><span class="btn-outline" data-pg-measure>Checked</span></label>',
    measureOnly: true
  },
  {
    name: 'card',
    partial: 'card',
    markup: '<div class="card"><div class="card-header" data-pg-measure>Header</div><div class="card-body">Body</div><div class="card-footer" data-pg-measure>Footer</div></div>'
  },
  {
    name: 'accordion',
    partial: 'accordion',
    markup: '<div class="accordion"><details class="accordion-item" open><summary class="accordion-header" data-pg-measure>Item</summary><div class="accordion-body">Body</div></details></div>'
  },
  { name: 'avatar', partial: 'avatar', markup: '<span class="avatar">AB</span>' },
  { name: 'avatar-subtle', partial: 'avatar', markup: '<span class="avatar avatar-subtle">AB</span>' },
  { name: 'chip', partial: 'chip', markup: '<span class="chip">Chip</span>' },
  { name: 'chip active', partial: 'chip', markup: '<span class="chip active">Selected</span>' },
  {
    name: 'list-group',
    partial: 'list-group',
    markup: '<ul class="list-group"><li class="list-group-item" data-pg-measure>Item</li><li class="list-group-item active" aria-current="true" data-pg-measure>Active</li></ul><div class="list-group mt-1"><a href="#" class="list-group-item list-group-item-action" data-pg-measure>Action</a></div>',
    measureOnly: true
  },
  {
    name: 'menu',
    partial: 'menu',
    markup: '<div class="menu show position-static"><button class="menu-item" type="button" data-pg-measure>Action</button><button class="menu-item active" type="button" data-pg-measure>Active</button></div>',
    measureOnly: true
  },
  {
    name: 'nav-tabs',
    partial: 'nav',
    markup: '<ul class="nav nav-tabs"><li class="nav-item"><a class="nav-link active" aria-current="page" href="#" data-pg-measure>Active</a></li><li class="nav-item"><a class="nav-link" href="#" data-pg-measure>Link</a></li></ul>',
    measureOnly: true
  },
  {
    name: 'nav-pills',
    partial: 'nav',
    markup: '<ul class="nav nav-pills"><li class="nav-item"><a class="nav-link active" aria-current="page" href="#" data-pg-measure>Active</a></li><li class="nav-item"><a class="nav-link" href="#" data-pg-measure>Link</a></li></ul>',
    measureOnly: true
  },
  {
    name: 'nav-underline',
    partial: 'nav',
    markup: '<ul class="nav nav-underline"><li class="nav-item"><a class="nav-link active" aria-current="page" href="#" data-pg-measure>Active</a></li><li class="nav-item"><a class="nav-link" href="#" data-pg-measure>Link</a></li></ul>',
    measureOnly: true
  },
  {
    name: 'navbar',
    partial: 'navbar',
    markup: '<div class="navbar navbar-expand"><div class="container-fluid"><a class="navbar-brand" href="#" data-pg-measure>Brand</a><ul class="navbar-nav"><li class="nav-item"><a class="nav-link active" aria-current="page" href="#" data-pg-measure>Home</a></li></ul></div></div>',
    measureOnly: true
  },
  {
    name: 'pagination',
    partial: 'pagination',
    markup: '<ul class="pagination mb-0"><li class="page-item"><a class="page-link" href="#" data-pg-measure>1</a></li><li class="page-item active"><a class="page-link" href="#" aria-current="page" data-pg-measure>2</a></li></ul>',
    measureOnly: true
  },
  {
    name: 'progress',
    partial: 'progress',
    markup: '<div class="progress" role="progressbar" aria-label="Example" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width: 50%" data-pg-measure></div></div>',
    measureOnly: true
  },
  {
    name: 'stepper',
    partial: 'stepper',
    markup: '<ol class="stepper mb-0"><li class="stepper-item active" data-pg-measure>Done</li><li class="stepper-item" data-pg-measure>Next</li></ol>',
    measureOnly: true,
    pseudo: '::before'
  },
  {
    name: 'toast',
    partial: 'toasts',
    markup: '<div class="toast show" role="status" aria-live="off"><div class="toast-header" data-pg-measure><strong class="me-auto">Toast</strong></div><div class="toast-body">Body</div></div>'
  },
  { name: 'table', partial: 'content/tables', markup: '<table class="table mb-0"><tbody><tr><td data-pg-measure>Cell</td></tr></tbody></table>', measureOnly: true },
  {
    name: 'table-striped',
    partial: 'content/tables',
    markup: '<table class="table table-striped mb-0"><tbody><tr><td data-pg-measure>Odd</td></tr><tr><td>Even</td></tr></tbody></table>',
    measureOnly: true
  },
  {
    name: 'table-hover',
    partial: 'content/tables',
    markup: '<table class="table table-hover mb-0"><tbody><tr><td data-pg-measure>Cell</td></tr></tbody></table>',
    measureOnly: true
  },
  { name: 'check', partial: 'forms/check', markup: '<input type="checkbox" class="check" checked aria-label="Checked">' },
  { name: 'radio', partial: 'forms/radio', markup: '<input type="radio" class="radio" checked aria-label="Checked">' },
  {
    name: 'switch',
    partial: 'forms/switch',
    markup: '<div class="switch"><input type="checkbox" role="switch" switch checked aria-label="On"></div>',
    pseudo: '::before'
  },
  { name: 'link', partial: 'content/reboot', markup: '<a href="#">Link</a>' },
  {
    name: 'focus-ring',
    partial: 'helpers/focus-ring',
    markup: '<a href="#" class="d-inline-flex focus-ring py-1 px-2 text-decoration-none border rounded-2">Focus ring</a>',
    focus: true
  },
  { name: 'theme-contrast', partial: 'utilities', markup: '<span class="d-inline-block px-2 theme-contrast">Contrast</span>' },
  { name: 'theme-subtle', partial: 'utilities', markup: '<span class="d-inline-block px-2 theme-subtle">Subtle</span>' },
  { name: 'theme-muted', partial: 'utilities', markup: '<span class="d-inline-block px-2 theme-muted">Muted</span>' },
  { name: 'theme-border', partial: 'utilities', markup: '<span class="d-inline-block px-2 theme-border">Border</span>' },

  // Partials that read no theme token.
  {
    name: 'breadcrumb',
    partial: 'breadcrumb',
    markup: '<ol class="breadcrumb mb-0"><li class="breadcrumb-item"><a class="breadcrumb-link" href="#" data-pg-measure>Home</a></li><li class="breadcrumb-divider"></li><li class="breadcrumb-item active" aria-current="page" data-pg-measure>Page</li></ol>',
    measureOnly: true
  },
  {
    name: 'carousel-indicators',
    partial: 'carousel',
    markup: '<div class="carousel"><div class="carousel-indicators position-static m-0"><button type="button" class="active" aria-current="true" aria-label="Slide 1" data-pg-measure></button><button type="button" aria-label="Slide 2" data-pg-measure></button></div></div>',
    measureOnly: true
  },
  {
    name: 'spinner',
    partial: 'spinner',
    markup: '<div class="spinner-border" role="status"><span class="visually-hidden">Loading…</span></div>'
  },
  { name: 'placeholder', partial: 'placeholder', markup: '<span class="placeholder d-inline-block w-100"></span>' },
  { name: 'btn-close', partial: 'buttons/close', markup: '<button type="button" class="btn-close" aria-label="Close"></button>' },
  { name: 'form-control', partial: 'forms/form-control', markup: '<input type="text" class="form-control" value="Value" aria-label="Text">' },
  {
    name: 'form-range',
    partial: 'forms/form-range',
    markup: '<div class="form-range"><input type="range" class="form-range-input" aria-label="Range"></div>',
    props: ['range-track-fill-bg', 'range-thumb-bg']
  },
  {
    name: 'otp',
    partial: 'forms/otp-input',
    markup: '<div class="otp"><input type="text" class="otp-input" maxlength="6" inputmode="numeric" aria-label="Code" data-pg-measure></div>'
  },
  {
    name: 'input-group',
    partial: 'forms/input-group',
    markup: '<div class="input-group"><span class="input-group-text" data-pg-measure>@</span><input type="text" class="form-control" aria-label="Username" data-pg-measure></div>',
    measureOnly: true
  },
  {
    name: 'datepicker day',
    partial: 'forms/datepicker',
    markup: '<div data-vc="calendar"><div data-vc="dates"><div data-vc-date data-vc-date-selected><button type="button" data-vc-date-btn data-pg-measure>13</button></div></div></div>',
    measureOnly: true
  },
  {
    name: 'dialog',
    partial: 'dialog',
    markup: '<dialog class="dialog dialog-instant" open aria-label="Example"><div class="dialog-header" data-pg-measure>Header</div><div class="dialog-body">Body</div></dialog>'
  },
  {
    name: 'drawer',
    partial: 'drawer',
    markup: '<dialog class="drawer drawer-instant" open aria-label="Example"><div class="drawer-header" data-pg-measure>Header</div><div class="drawer-body">Body</div></dialog>'
  },
  {
    name: 'popover',
    partial: 'popover',
    markup: '<div class="popover show popover-instant" role="presentation"><div class="popover-header" data-pg-measure>Title</div><div class="popover-body">Body</div></div>'
  },
  {
    name: 'tooltip',
    partial: 'tooltip',
    markup: '<div class="tooltip show tooltip-instant" role="tooltip"><div class="tooltip-inner" data-pg-measure>Tooltip</div></div>',
    measureOnly: true
  }
]

// The colors a theme can change.
const PROPERTIES = [
  'color',
  'background-color',
  'background-image',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline-color',
  'box-shadow',
  'text-decoration-color',
  'accent-color',
  'fill',
  'stroke'
]

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]'

const code = text => `<code>${text}</code>`
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Why a partial reads no theme token, from scripts/known-themes.mjs: the
// reason when intended (its backticks become <code>), or the tracking issue.
function knownNote(partial) {
  if (partial.issue) {
    return `<a href="https://github.com/julien-deramond/bootstrap-test-playground/issues/${partial.issue}">tracked in #${partial.issue}</a>`
  }

  return partial.reason ? `intended: ${escapeHtml(partial.reason).replace(/`([^`]+)`/g, '<code>$1</code>')}` : ''
}

const badge = (passed, label) => `<span class="badge ${passed ? 'badge-subtle theme-success' : 'theme-danger'}">${label}</span>`

// The measured elements of a cell's markup.
const measuredIn = (container, row) => {
  const marked = [...container.querySelectorAll('[data-pg-measure]')]
  const first = container.firstElementChild
  return row.measureOnly ? marked : [first, ...marked.filter(element => element !== first)]
}

// The custom property prefix of the config, set by run().
let prefix = 'bs-'

// What the theme can change in a cell, as one comparable string.
const signature = (elements, row) => JSON.stringify(elements.map(element => {
  if (row.focus) {
    element.focus({ focusVisible: true, preventScroll: true })
  }

  const read = style => [...PROPERTIES, ...(row.props ?? []).map(name => `--${prefix}${name}`)].map(name => style.getPropertyValue(name).trim())
  const values = [read(getComputedStyle(element)), ...(row.pseudo ? [read(getComputedStyle(element, row.pseudo))] : [])]
  if (row.focus) {
    element.blur()
  }

  return values
}))

// The cells repeat each component once per column, so their markup has no
// landmark (a navbar or a pagination is a <div>, not a <nav>), whose names
// would repeat too.

// Puts markup in a cell, inside the given wrappers (outermost first), out of
// the tab order. Returns the innermost wrapper.
const fill = (td, markup, classes) => {
  let container = td
  for (const name of classes) {
    const wrapper = document.createElement('div')
    wrapper.className = name
    container.append(wrapper)
    container = wrapper
  }

  container.innerHTML = markup
  for (const element of container.querySelectorAll(FOCUSABLE)) {
    element.tabIndex = -1
  }

  return container
}

const headerRow = (table, labels) => {
  const row = table.createTHead().insertRow()
  for (const label of labels) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.innerHTML = label
    row.append(th)
  }
}

const rowHeader = (row, content) => {
  const th = document.createElement('th')
  th.scope = 'row'
  th.innerHTML = content
  row.append(th)
  return th
}

// The generated list of partials, at the top, named like
// scripts/audit-themes.mjs names them. A partial no row covers is dimmed.
const renderPartials = () => {
  const covered = new Set(ROWS.map(row => row.partial))
  const list = (title, items) => {
    const column = document.createElement('div')
    column.className = 'md:col-6'
    column.innerHTML = `<h3 class="h6">${title} (${items.length})</h3><p class="mb-0">${items
      .map(({ name }) => (covered.has(name) ? code(name) : `<span class="fg-3">${code(name)} (no row)</span>`))
      .join(', ')}</p>`
    return column
  }

  document.querySelector('#theme-matrix-partials').replaceChildren(
    list('Read a theme token', partials.filter(({ themed }) => themed)),
    list('Read none', partials.filter(({ themed }) => !themed))
  )
}

const resetHost = themes => (themes.includes('danger') ? 'danger' : themes[0])

const buildMatrix = themes => {
  const table = document.querySelector('#theme-matrix')
  table.replaceChildren()
  const host = resetHost(themes)
  headerRow(table, [
    'Component',
    'Partial',
    'Verdict',
    'No theme',
    ...themes.map(theme => code(`.theme-${theme}`)),
    `${code('.theme-reset')} in ${code(`.theme-${host}`)}`
  ])
  const body = table.createTBody()
  return ROWS.map(row => {
    const tr = body.insertRow()
    tr.dataset.row = row.name
    rowHeader(tr, code(row.name))
    const partial = partials.find(({ name }) => name === row.partial)
    tr.insertCell().innerHTML = partial ?
      `${code(`_${partial.file.split('/').pop().replace(/^_/, '')}`)}<br><small class="fg-2">${partial.themed ? 'reads theme tokens' : `reads none<br><span data-pg-known>${knownNote(partial) || 'not in known-themes'}</span>`}</small>` :
      `${code(row.partial)}<br><small class="fg-2">partial not found</small>`
    const verdict = tr.insertCell()
    const none = fill(tr.insertCell(), row.markup, [''])
    const cells = themes.map(theme => fill(tr.insertCell(), row.markup, [`theme-${theme}`]))
    const reset = fill(tr.insertCell(), row.markup, [`theme-${host}`, 'theme-reset'])
    return { row, partial, verdict, none, cells, reset }
  })
}

const NESTING = [
  {
    name: 'ancestor',
    label: a => `A ${code(`.theme-${a}`)} ancestor, no class on the component: takes the ancestor's theme`,
    markup: a => `<div class="theme-${a}"><button type="button" class="btn-solid">Button</button></div>`,
    expected: a => `<button type="button" class="btn-solid theme-${a}">Button</button>`
  },
  {
    name: 'override',
    label: (a, b) => `${code(`.theme-${a}`)} ancestor, ${code(`.theme-${b}`)} child: the child's wins`,
    markup: (a, b) => `<div class="theme-${a}"><div class="theme-${b}"><button type="button" class="btn-solid">Button</button></div></div>`,
    expected: (a, b) => `<button type="button" class="btn-solid theme-${b}">Button</button>`
  },
  {
    name: 'reset',
    label: a => `${code(`.theme-${a}`)} &gt; ${code('.theme-reset')} &gt; component: looks like no theme`,
    markup: a => `<div class="theme-${a}"><div class="theme-reset"><button type="button" class="btn-solid">Button</button></div></div>`,
    expected: () => '<button type="button" class="btn-solid">Button</button>'
  },
  {
    name: 'contrast',
    label: (a, b, p) => `A link on a ${code(`.theme-${p}.theme-contrast`)} surface: uses ${code(`${p}-contrast`)}`,
    markup: (a, b, p) => `<div class="d-inline-block theme-${p} theme-contrast p-2"><a href="#">Link</a></div>`,
    expected: (a, b, p, prefix) => `<span class="d-inline-block p-2" style="color: var(--${prefix}${p}-contrast); background-color: var(--${prefix}${p}-bg)">${p}-contrast</span>`,
    target: 'a',
    colorOnly: true
  },
  {
    name: 'body',
    label: (a, b, p, prefix, bodyTheme) => `${code(`.theme-${bodyTheme}`)} on ${code('&lt;body&gt;')}, no class on the component: takes the body's theme`,
    markup: () => '<button type="button" class="btn-solid">Button</button>',
    expected: (a, b, p, prefix, bodyTheme) => `<button type="button" class="btn-solid theme-${bodyTheme}">Button</button>`
  }
]

const buildNesting = (themes, bodyTheme) => {
  const table = document.querySelector('#theme-matrix-nesting')
  table.replaceChildren()
  headerRow(table, ['Case', 'Rendering', 'Should look like', 'Result'])
  const body = table.createTBody()
  const a = resetHost(themes)
  const b = themes.find(theme => theme !== a && theme === 'success') ?? themes.find(theme => theme !== a) ?? a
  const p = themes.includes('primary') ? 'primary' : themes[0]
  const args = [a, b, p, prefix, bodyTheme]
  return NESTING.map(nesting => {
    const tr = body.insertRow()
    tr.dataset.case = nesting.name
    rowHeader(tr, nesting.label(...args))
    const actual = fill(tr.insertCell(), nesting.markup(...args), [''])
    const expected = fill(tr.insertCell(), nesting.expected(...args), [''])
    const result = tr.insertCell()
    return { nesting, actual, expected, result }
  })
}

const measureNesting = (cases, bodyTheme, bodyThemeSet) => cases.map(({ nesting, actual, expected, result }) => {
  // The "reset" case compares with an unthemed component, which a theme on
  // <body> themes too.
  if (nesting.name === 'reset' && bodyThemeSet) {
    result.textContent = 'n/a while <body> has a theme'
    return { name: nesting.name, pass: null }
  }

  const target = actual.querySelector(nesting.target ?? 'button')
  // The contrast case compares the link's color alone with a probe's.
  const values = element => (nesting.colorOnly ? getComputedStyle(element).color : signature([element], {}))

  // Without a theme picked for <body>, the body case adds one for the measure.
  const temporary = nesting.name === 'body' && !bodyThemeSet
  if (temporary) {
    document.body.classList.add(`theme-${bodyTheme}`)
  }

  const pass = values(target) === values(expected.firstElementChild)
  if (temporary) {
    document.body.classList.remove(`theme-${bodyTheme}`)
  }

  result.innerHTML = badge(pass, pass ? 'Pass' : 'Fail')
  return { name: nesting.name, pass }
})

const select = document.querySelector('#theme-matrix-body')

const run = () => {
  const colors = themeColors()
  const { themes } = colors
  prefix = colors.prefix
  const bodyThemeSet = themes.includes(select.value)
  const bodyTheme = bodyThemeSet ? select.value : resetHost(themes)

  // The control's options follow the config's theme colors.
  select.replaceChildren(new Option('None', ''), ...themes.map(theme => new Option(`theme-${theme}`, theme, false, theme === bodyTheme && bodyThemeSet)))

  renderPartials()
  const rows = buildMatrix(themes)
  const cases = buildNesting(themes, bodyTheme)

  // Transitions off, so a theme added to <body> or a focus doesn't catch a
  // color halfway.
  const still = document.head.appendChild(document.createElement('style'))
  still.textContent = '*, ::before, ::after { transition: none !important; animation: none !important; }'

  const results = rows.map(({ row, partial, verdict, none, cells, reset }) => {
    const noTheme = signature(measuredIn(none, row), row)
    const same = themes.filter((theme, index) => signature(measuredIn(cells[index], row), row) === noTheme)
    const reacting = cells.length - same.length
    const resetMatches = signature(measuredIn(reset, row), row) === noTheme
    const reacts = reacting > 0
    verdict.innerHTML = [
      reacts ? (reacting === cells.length ? 'Reacts' : `Reacts to ${reacting} of ${cells.length}<br><small class="fg-2">same as no theme: ${same.join(', ')}</small>`) : 'Doesn’t react',
      bodyThemeSet ? '' : `<br><small>${badge(resetMatches, resetMatches ? 'Reset = no theme' : 'Reset ≠ no theme')}</small>`
    ].join('')
    return {
      name: row.name,
      partial: row.partial,
      themed: partial?.themed ?? null,
      known: partial?.themed === false ? Boolean(partial.reason || partial.issue) : null,
      reacts,
      reacting,
      same,
      total: cells.length,
      resetMatchesNone: bodyThemeSet ? null : resetMatches
    }
  })

  const nesting = measureNesting(cases, bodyTheme, bodyThemeSet)

  void getComputedStyle(html).color
  still.remove()

  const reacting = results.filter(result => result.reacts)
  const resetMismatches = results.filter(result => result.resetMatchesNone === false)
  const failedNesting = nesting.filter(result => result.pass === false)
  document.querySelector('#theme-matrix-summary').innerHTML = [
    `${themes.length} theme colors (${themes.map(theme => code(theme)).join(', ')}), prefix ${code(`--${prefix}`)}`,
    `${reacting.length} of ${results.length} rows react to a theme`,
    bodyThemeSet ? 'reset invariant not checked while &lt;body&gt; has a theme' : `${resetMismatches.length ? `<strong>${resetMismatches.length}</strong> rows where` : 'on every row,'} reset ${resetMismatches.length ? 'differs from' : 'matches'} no theme`,
    `nesting: ${failedNesting.length ? `<strong>${failedNesting.length} failing</strong>` : 'every case passes'}`
  ].join(' · ')

  window.playgroundThemeMatrix = { prefix, themes, rows: results, nesting }
}

select.addEventListener('change', () => {
  for (const option of select.options) {
    document.body.classList.toggle(`theme-${option.value}`, option.value !== '' && option.selected)
  }

  run()
})

// Bootstrap's styles are in once `load` fires, and a config picked with
// ?config= once `#playground-config-pending` is gone. Timers rather than
// requestAnimationFrame, which stops in hidden tabs.
const start = () => {
  if (document.readyState !== 'complete' || document.querySelector('#playground-config-pending')) {
    setTimeout(start, 50)
    return
  }

  run()
  // Tests and screenshots wait for this to go.
  delete html.dataset.playgroundBusy
}

start()
