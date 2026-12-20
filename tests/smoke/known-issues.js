// Smoke scenarios and keyboard walkthrough steps that fail because of a known
// upstream bug, each with its tracking issue in this repository (see
// "Upstream issue tracking" in CLAUDE.md).
//
// - `scenario` (smoke.spec.js): the scenario is marked `test.fail()`, so
//   Playwright reports it as soon as it passes again.
// - `walkthrough` and `step` (keyboard.spec.js): that step may fail, and the
//   walkthrough fails as soon as it passes again. `dirs` limits an entry to
//   `ltr` or `rtl`.
//
// Either way, remove the entry once it passes. `configs` limits an entry to
// some configs (or `dist`), and `engines` to some engines (chromium, firefox,
// webkit): an engine-only failure is usually a browser difference that
// Bootstrap doesn't handle. `js-api …` scenarios are the tests of
// pages/js-api.html, named like the tests, and `states …` scenarios the
// state pairs of pages/states.html (states.spec.js), named after the table
// and the indeterminate column. `scenario: 'overlays'` entries name a `case` of
// pages/overlays.html (overlays.spec.js), like `placement` ones for placement.spec.js.
// `scenario: 'compositions'` entries name a `case` of pages/compositions.html
// (compositions.spec.js) the same way. `scenario: 'color-modes'` entries name a
// `table` of pages/color-modes.html, an `overlay` column and, when not every
// row fails, the `rows` (color-modes.spec.js): every cell they match must fail.
export default [
  // Tooltips and popovers are appended to <body> by default, outside the
  // subtree that sets the color mode. Same cause as the shadow host case.
  { scenario: 'color-modes', table: 'nested-checks', overlay: 'tooltip', issue: 484 },
  { scenario: 'color-modes', table: 'nested-checks', overlay: 'popover', issue: 484 },
  // Only `[data-bs-theme="dark"]` switches the caret, so a light subtree of a
  // dark page, a custom light mode in it and `.color-scheme-dark` miss it.
  {
    scenario: 'color-modes',
    table: 'nested-checks',
    overlay: 'caret',
    rows: ['light-in-dark', 'three-levels', 'sepia-in-dark', 'color-scheme-only'],
    issue: 180
  },
  // The config copies the docs' `blue` mode from before its fix, which added
  // `color-scheme: dark`: the config needs a refresh, then this entry goes.
  {
    scenario: 'color-modes', table: 'mode-checks', overlay: 'color-scheme', rows: ['blue'], configs: ['color-modes-custom'], issue: 202
  },
  {
    walkthrough: 'combobox', step: 'Space picks an option, closes the list and focuses the toggle', issue: 509
  },
  {
    walkthrough: 'tab', step: 'The forward arrow selects the next tab', dirs: ['rtl'], issue: 325
  },
  {
    walkthrough: 'tab', step: 'The back arrow selects the previous tab', dirs: ['rtl'], issue: 325
  },
  { walkthrough: 'collapse', step: 'Space toggles a collapse from a link with role="button"', issue: 328 },
  { walkthrough: 'menu', step: 'Space opens a menu from a link with role="button"', issue: 328 },
  { walkthrough: 'drawer', step: 'Space opens a drawer from a link with role="button"', issue: 328 },
  { scenario: 'js-api precedence popover', issue: 322 },
  { scenario: 'js-api precedence tooltip', issue: 322 },
  { scenario: 'js-api precedence scrollspy', issue: 323 }
]
