// What `npm run check-v5` compares: Bootstrap 5.3's own CSS (the pinned
// `bootstrap5` dev dependency) against configs/v5/ compiled from Bootstrap v6.
// Two lists: the root custom properties of v5 with the v6 token that carries
// each, and a set of components written in both versions' markup, whose
// computed styles must agree.

const THEMES = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark']

const COLORS = ['blue', 'indigo', 'purple', 'pink', 'red', 'orange', 'yellow', 'green', 'teal', 'cyan']
const GRAYS = [100, 200, 300, 400, 500, 600, 700, 800, 900]

// [v5 property, v6 property, kind]. A kind says how the value is read:
// `color` through a canvas, `length` as computed pixels, `text` as it is.
export const TOKENS = [
  ...COLORS.map(name => [`--bs-${name}`, `--bs-${name}-500`, 'color']),
  ['--bs-black', '--bs-black', 'color'],
  ['--bs-white', '--bs-white', 'color'],
  ['--bs-gray', '--bs-gray-600', 'color'],
  ['--bs-gray-dark', '--bs-gray-800', 'color'],
  ...GRAYS.map(step => [`--bs-gray-${step}`, `--bs-gray-${step}`, 'color']),
  ...THEMES.flatMap(theme => [
    [`--bs-${theme}`, `--bs-${theme}-base`, 'color'],
    [`--bs-${theme}-text-emphasis`, `--bs-${theme}-fg-emphasis`, 'color'],
    [`--bs-${theme}-bg-subtle`, `--bs-${theme}-bg-subtle`, 'color'],
    [`--bs-${theme}-border-subtle`, `--bs-${theme}-border`, 'color']
  ]),
  ['--bs-body-color', '--bs-fg-body', 'color'],
  ['--bs-body-bg', '--bs-bg-body', 'color'],
  ['--bs-secondary-color', '--bs-fg-1', 'color'],
  ['--bs-tertiary-color', '--bs-fg-4', 'color'],
  ['--bs-secondary-bg', '--bs-bg-2', 'color'],
  ['--bs-tertiary-bg', '--bs-bg-1', 'color'],
  ['--bs-link-color', '--bs-link-color', 'color'],
  ['--bs-link-hover-color', '--bs-link-hover-color', 'color'],
  ['--bs-code-color', '--bs-code-color', 'color'],
  ['--bs-border-color', '--bs-border-color', 'color'],
  ['--bs-border-color-translucent', '--bs-border-color-translucent', 'color'],
  ['--bs-focus-ring-color', '--bs-focus-ring-color', 'color'],
  ['--bs-body-font-family', '--bs-body-font-family', 'text'],
  ['--bs-font-monospace', '--bs-font-mono', 'text'],
  ['--bs-body-font-size', '--bs-body-font-size', 'length'],
  ['--bs-body-font-weight', '--bs-body-font-weight', 'text'],
  ['--bs-body-line-height', '--bs-body-line-height', 'text'],
  ['--bs-border-width', '--bs-border-width', 'length'],
  ['--bs-border-radius', '--bs-radius-4', 'length'],
  ['--bs-border-radius-sm', '--bs-radius-3', 'length'],
  ['--bs-border-radius-lg', '--bs-radius-5', 'length'],
  ['--bs-border-radius-xl', '--bs-radius-9', 'length'],
  ['--bs-border-radius-pill', '--bs-radius-pill', 'length'],
  ['--bs-focus-ring-width', '--bs-focus-ring-width', 'length'],
  ['--bs-box-shadow', '--bs-box-shadow', 'shadow'],
  ['--bs-box-shadow-sm', '--bs-box-shadow-sm', 'shadow'],
  ['--bs-box-shadow-lg', '--bs-box-shadow-lg', 'shadow'],
  ['--bs-box-shadow-inset', '--bs-box-shadow-inset', 'shadow']
]

const COLOR_PROPS = ['color', 'background-color', 'border-top-color']
const BOX_PROPS = ['padding-top', 'padding-right', 'border-top-width', 'border-top-left-radius', 'height']
const TEXT_PROPS = ['font-size', 'font-weight', 'line-height']

const v5Button = (variant, extra = '') => `<button type="button" id="probe" class="btn btn-${variant}${extra}">Button</button>`
const v6Button = (kind, theme, extra = '') => `<button type="button" id="probe" class="btn-${kind} theme-${theme}${extra}">Button</button>`

export const PROBES = [
  { name: 'body', v5: '<p id="probe">Text</p>', v6: '<p id="probe">Text</p>', props: ['font-family', 'margin-bottom', ...COLOR_PROPS.slice(0, 1), ...TEXT_PROPS] },
  { name: 'h1', v5: '<h1 id="probe">Heading</h1>', v6: '<h1 id="probe">Heading</h1>', props: ['font-size', 'font-weight', 'line-height', 'margin-bottom'] },
  { name: 'h4', v5: '<h4 id="probe">Heading</h4>', v6: '<h4 id="probe">Heading</h4>', props: ['font-size', 'font-weight', 'line-height', 'margin-bottom'] },
  { name: 'link', v5: '<a id="probe" href="#">Link</a>', v6: '<a id="probe" href="#">Link</a>', props: ['color', 'text-decoration-line'] },
  { name: 'code', v5: '<code id="probe">code</code>', v6: '<code id="probe">code</code>', props: ['color', 'font-size', 'font-family'] },
  { name: 'hr', v5: '<hr id="probe">', v6: '<hr id="probe">', props: ['border-top-width', 'margin-top', 'margin-bottom'] },
  ...THEMES.flatMap(theme => [
    { name: `btn-${theme}`, v5: v5Button(theme), v6: v6Button('solid', theme), props: [...COLOR_PROPS, ...BOX_PROPS, ...TEXT_PROPS] },
    { name: `btn-outline-${theme}`, v5: v5Button(`outline-${theme}`), v6: v6Button('outline', theme), props: COLOR_PROPS }
  ]),
  { name: 'btn-sm', v5: v5Button('primary', ' btn-sm'), v6: v6Button('solid', 'primary', ' btn-sm'), props: [...BOX_PROPS, ...TEXT_PROPS] },
  { name: 'btn-lg', v5: v5Button('primary', ' btn-lg'), v6: v6Button('solid', 'primary', ' btn-lg'), props: [...BOX_PROPS, ...TEXT_PROPS] },
  { name: 'btn-link', v5: '<button type="button" id="probe" class="btn btn-link">Link</button>', v6: '<button type="button" id="probe" class="btn btn-link">Link</button>', props: ['color', 'background-color'] },
  {
    name: 'form-control',
    v5: '<input id="probe" class="form-control" value="Text">',
    v6: '<input id="probe" class="form-control" value="Text">',
    props: [...COLOR_PROPS, ...BOX_PROPS, ...TEXT_PROPS, 'box-shadow']
  },
  {
    name: 'form-control-sm',
    v5: '<input id="probe" class="form-control form-control-sm" value="Text">',
    v6: '<input id="probe" class="form-control form-control-sm" value="Text">',
    props: [...BOX_PROPS, ...TEXT_PROPS]
  },
  {
    name: 'form-control-lg',
    v5: '<input id="probe" class="form-control form-control-lg" value="Text">',
    v6: '<input id="probe" class="form-control form-control-lg" value="Text">',
    props: [...BOX_PROPS, ...TEXT_PROPS]
  },
  {
    name: 'card',
    v5: '<div id="probe" class="card"><div class="card-body" id="probe-body">Body</div></div>',
    v6: '<div id="probe" class="card"><div class="card-body" id="probe-body">Body</div></div>',
    props: [...COLOR_PROPS, 'border-top-width', 'border-top-left-radius', 'box-shadow'],
    inner: { selector: '#probe-body', props: ['padding-top', 'padding-left'] }
  },
  {
    name: 'card-header',
    v5: '<div class="card"><div id="probe" class="card-header">Header</div></div>',
    v6: '<div class="card"><div id="probe" class="card-header">Header</div></div>',
    props: ['background-color', 'padding-top', 'padding-left', 'border-bottom-width', 'border-bottom-color']
  },
  {
    name: 'list-group-item',
    v5: '<ul class="list-group"><li id="probe" class="list-group-item">Item</li></ul>',
    v6: '<ul class="list-group"><li id="probe" class="list-group-item">Item</li></ul>',
    props: [...COLOR_PROPS, 'padding-top', 'padding-left', 'border-top-width', 'border-top-left-radius']
  },
  {
    name: 'page-link',
    v5: '<ul class="pagination"><li class="page-item"><a id="probe" class="page-link" href="#">1</a></li></ul>',
    v6: '<ul class="pagination"><li class="page-item"><a id="probe" class="page-link" href="#">1</a></li></ul>',
    props: [...COLOR_PROPS, 'padding-top', 'padding-left', 'border-top-width', 'border-top-left-radius', 'font-size']
  },
  {
    name: 'progress',
    v5: '<div id="probe" class="progress" role="progressbar" aria-label="Progress" aria-valuenow="25" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" id="probe-bar" style="width: 25%"></div></div>',
    v6: '<div id="probe" class="progress" role="progressbar" aria-label="Progress" aria-valuenow="25" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" id="probe-bar" style="width: 25%"></div></div>',
    props: ['height', 'background-color', 'border-top-left-radius', 'font-size'],
    inner: { selector: '#probe-bar', props: ['background-color', 'color'] }
  },
  {
    name: 'check',
    v5: '<input id="probe" type="checkbox" class="form-check-input" checked aria-label="Check">',
    v6: '<input id="probe" type="checkbox" class="check" checked aria-label="Check">',
    props: ['width', 'height', 'background-color', 'border-top-width', 'border-top-color', 'border-top-left-radius']
  },
  {
    name: 'table',
    v5: '<table class="table"><tbody><tr><td id="probe">Cell</td></tr></tbody></table>',
    v6: '<table class="table"><tbody><tr><td id="probe">Cell</td></tr></tbody></table>',
    props: ['padding-top', 'padding-left', 'border-bottom-width', 'border-bottom-color', 'color']
  },
  ...['primary', 'danger'].map(theme => ({
    name: `badge-${theme}`,
    v5: `<span id="probe" class="badge text-bg-${theme}">Badge</span>`,
    v6: `<span id="probe" class="badge theme-${theme}">Badge</span>`,
    props: [...COLOR_PROPS, 'padding-top', 'padding-left', 'border-top-width', 'border-top-left-radius', ...TEXT_PROPS]
  })),
  ...['primary', 'danger', 'warning'].map(theme => ({
    name: `alert-${theme}`,
    v5: `<div id="probe" class="alert alert-${theme}" role="alert">Alert</div>`,
    v6: `<div id="probe" class="alert theme-${theme}" role="alert">Alert</div>`,
    props: [...COLOR_PROPS, 'padding-top', 'padding-left', 'border-top-width', 'border-top-left-radius', 'margin-bottom']
  }))
]

// Two rgba arrays (0-255, alpha 0-1) match when each channel is within one step
// of 8-bit rounding, and alpha within 1%.
export function sameColor(a, b) {
  return a.length === 4 && b.length === 4 &&
    a.slice(0, 3).every((channel, index) => Math.abs(channel - b[index]) <= 1) &&
    Math.abs(a[3] - b[3]) <= 0.01
}

// "rgb(13, 110, 253)" or "rgba(…)" from a computed color, to compare; what the
// browser can't read as sRGB (an oklch() it keeps as is) comes back undefined.
export function parseRgb(value) {
  const match = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(value.trim())
  if (!match) {
    return
  }

  const alpha = match[4] === undefined ? 1 : (match[4].endsWith('%') ? Number.parseFloat(match[4]) / 100 : Number.parseFloat(match[4]))
  return [Number(match[1]), Number(match[2]), Number(match[3]), alpha]
}

// Pixel lengths ("6px", "0.375px") agree within a quarter of a pixel.
export function sameLength(a, b) {
  const x = Number.parseFloat(a)
  const y = Number.parseFloat(b)
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 0.25
}

// Text values agree once whitespace and quote style are the same.
export const normalizeText = value => value.replace(/["']/g, '"').replace(/\s+/g, ' ').trim()
