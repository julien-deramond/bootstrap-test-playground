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
// (compositions.spec.js) the same way.
export default [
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
