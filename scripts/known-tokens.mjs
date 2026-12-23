// Findings of scripts/audit-tokens.mjs that are known: tracked as an upstream
// bug (`issue`, a tracking issue in this repository) or intended (`reason`).
// Each entry matches one kind and either a list of tokens or a pattern, in
// every config or only in the ones `configs` names. A reproduction copied from
// a config (`npm run new-issue pg-173 -- --config no-shadows`) records it in
// its page's `<meta name="playground-config">`, so the entries of that config
// apply to it too, like those of its sources to a config written by
// compose-config: don't add either to `configs`.
// Tokens are named like in the Sass source, without the `bs-` prefix.
//
// When an upstream fix lands, remove its tokens here: the audit fails on an
// entry that no longer matches anything (see "Upstream issue tracking" in
// CLAUDE.md).
export default [
  // Read without a fallback, never defined

  { kind: 'undefined', issue: 521, tokens: ['--nav-link-font-weight'] },
  {
    kind: 'undefined', issue: 182, configs: ['brand'], tokens: ['--info-bg', '--info-fg-emphasis', '--secondary-fg']
  },
  {
    kind: 'undefined', issue: 187, configs: ['weights'], tokens: ['--font-weight-semibold']
  },
  {
    kind: 'undefined', issue: 216, configs: ['partial'], tokens: ['--tooltip-arrow-height', '--tooltip-border-radius', '--tooltip-padding-x', '--tooltip-padding-y']
  },
  {
    kind: 'undefined', configs: ['partial'], reason: '`.card-header-tabs` is a nav, and the config leaves the nav partial out', tokens: ['--nav-tabs-border-width']
  },
  {
    kind: 'undefined',
    reason: 'opt-in hook: while it’s unset, the property falls back to its inherited or initial value',
    tokens: ['--body-text-align', '--heading-font-family', '--heading-font-style', '--legend-font-weight', '--form-text-font-style', '--form-text-font-weight']
  },

  // Read with a fallback, never defined

  { kind: 'hook', reason: 'set inline by Bootstrap’s JavaScript', tokens: ['--carousel-interval', '--range-fill'] },
  {
    kind: 'hook', configs: ['reboot-only'], reason: 'set by the `.theme-*` helpers and the shadow utilities, which bootstrap-reboot leaves out, so the fallback applies', tokens: ['--sc', '--so', '--theme-fg', '--theme-fg-emphasis']
  },
  {
    kind: 'hook', configs: ['reboot-only'], reason: 'set by `.form-control`, which bootstrap-reboot leaves out, so the date and time pickers’ indicator falls back to its default offset', tokens: ['--control-padding-x']
  },
  {
    kind: 'hook',
    reason: 'customization hook with a default',
    tokens: [
      '--accordion-body-padding-x',
      '--accordion-body-padding-y',
      '--accordion-btn-padding-x',
      '--accordion-btn-padding-y',
      '--accordion-radius',
      '--avatar-font-weight',
      '--breadcrumb-padding-x',
      '--breadcrumb-padding-y',
      '--chip-font-size',
      '--chip-font-weight',
      '--chip-line-height',
      '--drawer-sheet-width',
      '--dt-font-weight',
      '--heading-font-weight',
      '--hr-margin-y',
      '--initialism-font-size',
      '--link-hover-decoration',
      '--list-inline-padding',
      '--small-font-size',
      '--sub-sup-font-size',
      '--icon-link-transform',
      '--label-color',
      '--label-font-size',
      '--label-font-style',
      '--label-font-weight',
      '--label-margin-bottom',
      '--menu-border-color',
      '--menu-border-radius',
      '--menu-border-width',
      '--menu-item-font-weight',
      '--nav-link-border-color',
      '--navbar-bg',
      '--stack-align-self',
      '--stack-flex',
      '--stepper-align-items',
      '--toast-border-radius',
      '--toast-color',
      '--vr-border-width'
    ]
  },

  // Defined, never read

  { kind: 'unused', reason: 'color scale, for users and utilities', pattern: /^--[a-z]+-\d{3}$/ },
  { kind: 'unused', reason: 'scale step, for users and utilities', pattern: /^--(spacer|radius|z|font-size|line-height)-(n?\d+|\d*x[sl])$/ },
  { kind: 'unused', reason: 'scale step, for users and utilities', tokens: ['--box-shadow-xs', '--font-weight-light', '--font-weight-lighter'] },
  {
    kind: 'unused', configs: ['v5'], reason: 'the config sets `$shadows` to Bootstrap 5’s fixed values, which the shadow color, strength and opacity tokens no longer feed', tokens: ['--sc', '--so', '--shadow-color', '--shadow-strength']
  },
  {
    kind: 'unused', configs: ['utilities-custom'], reason: 'the config’s `variables` list exposes each .text-shadow-* value, for users', tokens: ['--text-shadow']
  },
  {
    kind: 'unused', configs: ['partial'], reason: 'global tokens for the components the config leaves out', tokens: ['--box-shadow', '--box-shadow-xl', '--z-dialog', '--z-drawer', '--z-popover', '--z-toast', '--z-tooltip']
  },
  {
    kind: 'unused', configs: ['reboot-only', 'utilities-only'], reason: 'root defines every global token, and the entry point leaves out the components that read them', pattern: /^--/
  },
  {
    kind: 'unused', configs: ['weights'], reason: 'the weight the config adds to $font-weights, for users (the .fw-black utility uses the raw value)', tokens: ['--font-weight-black']
  },
  { kind: 'unused', reason: 'read by Bootstrap’s JavaScript (NavOverflow)', pattern: /^--breakpoint-/ },
  {
    kind: 'unused',
    reason: 'read by Bootstrap’s JavaScript (Menu): Sass writes `--bs-menu-stack-submenus` whatever the prefix, which is the name the JavaScript reads',
    tokens: ['--menu-stack-submenus', '--bs-menu-stack-submenus']
  },
  { kind: 'unused', reason: 'generated from the color maps and the theme API, for users', tokens: ['--bg-inherit', '--fg-inherit', '--theme-base'] },
  { kind: 'unused', reason: 'the shadcn config sets --btn-font-weight directly', tokens: ['--btn-input-font-weight'] },
  {
    kind: 'unused',
    configs: ['no-transitions'],
    reason: '$enable-transitions: false removes the transitions, the progress bar stripes and the carousel progress indicator, not their tokens',
    pattern: /transition|^--carousel-(fade|indicator-(opacity|width))-(duration|timing)$|^--carousel-indicator-progress-bg$|^--progress-bar-animation$/
  },
  {
    kind: 'unused',
    configs: ['no-rounded'],
    reason: '$enable-rounded: false removes the border-radius declarations, not their tokens',
    pattern: /-radius$/
  },
  {
    kind: 'unused',
    configs: ['no-shadows', 'pg-173'],
    reason: '$enable-shadows: false removes the box-shadow declarations, not their tokens',
    pattern: /-box-shadow$/
  },
  {
    kind: 'unused',
    configs: ['grid-css-only'],
    reason: 'containers set --gutter-y for .row, which $enable-grid-classes: false removes',
    tokens: ['--gutter-y']
  },
  {
    kind: 'unused',
    issue: 125,
    tokens: [
      '--card-subtitle-color',
      '--check-indeterminate-bg',
      '--check-indeterminate-border-color',
      '--form-text-margin-top',
      '--nav-tabs-border-radius',
      '--navbar-toggler-width',
      '--navbar-toggler-padding-y',
      '--navbar-toggler-padding-x',
      '--navbar-toggler-font-size',
      '--navbar-toggler-border-color',
      '--navbar-toggler-border-radius',
      '--switch-checked-indicator-bg',
      '--table-active-bg',
      '--table-hover-bg',
      '--table-striped-bg'
    ]
  },
  { kind: 'unused', issue: 422, tokens: ['--menu-spacer'] },
  { kind: 'unused', issue: 423, tokens: ['--check-active-bg', '--check-active-border-color'] },
  { kind: 'unused', issue: 508, tokens: ['--drawer-inline'] },
  {
    kind: 'unused', configs: ['partial'], reason: 'the chip tokens a combobox sets on its chips, and the config leaves the chip partial out', tokens: ['--chip-border-radius', '--chip-dismiss-size', '--chip-gap', '--chip-height', '--chip-padding-x']
  },

  // Defined on a component, read on an unrelated selector

  { kind: 'foreign', reason: '.page-link sits inside .pagination', pattern: /^--pagination-/ },
  { kind: 'foreign', reason: '.combobox-toggle is also a .form-control', tokens: ['--control-padding-x'] },
  { kind: 'foreign', reason: '.combobox-search sits inside the combobox’s .menu', tokens: ['--menu-bg', '--menu-padding-x', '--menu-padding-y'] },
  { kind: 'foreign', reason: '.combobox-placeholder sits inside .combobox-toggle, which is also a .form-control', tokens: ['--control-placeholder-color'] },
  { kind: 'foreign', reason: 'Range’s value bubble is also a .tooltip', tokens: ['--tooltip-arrow-height'] }
]
