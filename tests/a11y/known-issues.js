// Accessibility violations that the scan expects. Each entry names the axe
// rule (`color-contrast`), optionally a `target` regular expression matched
// against the node's selector and, for color-contrast, the `colors` axe
// measured (`#ffffff on #0087fe`), the exact pages it happens on, `themes`
// to limit it to light or dark, and `configs` to limit it to some configs.
// `state: 'open'` puts an entry in the scan of open overlays
// (overlays.spec.js) instead of the page scan, `rule: 'focus-appearance'`
// in the focus ring check (focus.spec.js), `rule: 'pairing-contrast'` in
// the pairing contrast check (contrast.spec.js), `rule: 'focus-obscured'`
// in the focus obscured check (focus-obscured.spec.js), `rule: 'reflow'`,
// `'text-spacing'` or `'resize-text'` in the reflow check (reflow.spec.js:
// 320px wide, text spacing and 200% text), `state: 'best-practice'` in the
// best practices scan (a11y.spec.js, `<page> best practices`), and
// `keyboard-trap`, `hidden-stop`, `skipped-stop`, `focus-not-visible` or
// `reverse-order` in the Tab walk (tab-walk.spec.js). `dirs` limits an entry to
// `ltr` or `rtl` (the Tab walk, and A11Y_DIRS for the page scan, the open
// overlays and the focus rings); without it, an entry applies to both, so a
// violation that happens in one direction only needs it. `platforms` limits an
// entry to some operating systems (`darwin`, `linux`, `win32`), for a
// violation that only their fonts cause, like text a few pixels wider on macOS
// than on the Linux runners CI uses.
// Without `configs`, an entry is expected with the default config and allowed
// with every other one; with it, it's expected with exactly those. An
// element that violates the same rule with the default config, under an
// entry, is that entry's with every config, whatever its colors. Then
// either `issue`, the tracking issue of an upstream bug in this repository,
// or `reason` when the markup or a config's choice is intended, never both.
// If an entry stops matching on one of its pages, the run fails, so the entry
// gets removed and the tracking issue checked (see "Upstream issue tracking"
// in CLAUDE.md).
/* eslint-disable max-lines -- one list of entries, grouped by issue: splitting it would only hide them */
import v5 from './known-v5.js'

export default [
  {
    rule: 'color-contrast',
    colors: '#006ac9 on #c9eaff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-accordion.html',
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/icons.html',
      '/pages/states.html',
      '/pages/stress-text.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008c45 on #cff1dd',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/kitchen-sink/utilities-z-index.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/print.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008ec4 on #f6f7f8',
    themes: ['light'],
    pages: ['/pages/theme-matrix.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008c45 on #f6f7f8',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-navbar.html',
      '/pages/checkout.html',
      '/pages/focus.html',
      '/pages/stress-narrow.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008c45 on #ffffff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/customize-components.html',
      '/kitchen-sink/forms-field.html',
      '/kitchen-sink/forms-validation.html',
      '/kitchen-sink/helpers-focus-ring.html',
      '/kitchen-sink/helpers-icon-link.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-link.html',
      '/kitchen-sink/utilities-text-decoration.html',
      '/pages/cheatsheet.html',
      '/pages/dialogs.html',
      '/pages/focus.html',
      '/pages/forms-matrix.html',
      '/pages/states.html',
      '/pages/theme-matrix.html',
      '/screens/settings.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008ec4 on #cbf2ff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-drawer.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008ec4 on #ffffff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/helpers-focus-ring.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-link.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/print.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#77828c on #171a1d',
    themes: ['dark'],
    pages: [
      '/pages/cheatsheet.html',
      '/screens/cards.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#a87700 on #fff6d3',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/icons.html',
      '/pages/js-api.html',
      '/pages/print.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#a87700 on #ffffff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/helpers-focus-ring.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-link.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #0087fe',
    themes: ['dark'],
    pages: [
      '/kitchen-sink/components-card.html',
      '/pages/features.html',
      '/pages/focus.html',
      '/pages/footers.html',
      '/pages/headers.html',
      '/pages/heroes.html',
      '/pages/list-groups.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #0087fe',
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-carousel.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-collapse.html',
      '/kitchen-sink/components-dialog.html',
      '/kitchen-sink/components-drawer.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-navbar.html',
      '/kitchen-sink/components-placeholder.html',
      '/kitchen-sink/components-popover.html',
      '/kitchen-sink/components-progress.html',
      '/kitchen-sink/components-scrollspy.html',
      '/kitchen-sink/components-spinner.html',
      '/kitchen-sink/components-tab.html',
      '/kitchen-sink/components-toasts.html',
      '/kitchen-sink/components-toggler.html',
      '/kitchen-sink/components-tooltip.html',
      '/kitchen-sink/customize-components.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/forms-datepicker.html',
      '/kitchen-sink/forms-field.html',
      '/kitchen-sink/forms-form-control.html',
      '/kitchen-sink/forms-layout.html',
      '/kitchen-sink/forms-overview.html',
      '/kitchen-sink/forms-validation.html',
      '/kitchen-sink/helpers-hover-lift.html',
      '/kitchen-sink/helpers-stacks.html',
      '/kitchen-sink/helpers-stretched-link.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-display.html',
      '/kitchen-sink/utilities-motion.html',
      '/kitchen-sink/utilities-padding.html',
      '/kitchen-sink/utilities-position.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/album.html',
      '/pages/buttons.html',
      '/pages/carousel.html',
      '/pages/cheatsheet.html',
      '/pages/checkout.html',
      '/pages/coexistence.html',
      '/pages/dialogs.html',
      '/pages/features.html',
      '/pages/focus.html',
      '/pages/footers.html',
      '/pages/forced-colors.html',
      '/pages/headers.html',
      '/pages/heroes.html',
      '/pages/js-api.html',
      '/pages/jumbotron.html',
      '/pages/jumbotrons.html',
      '/pages/list-groups.html',
      '/pages/marketing-pricing.html',
      '/pages/marketing-product.html',
      '/pages/masonry.html',
      '/pages/menus.html',
      '/pages/navbar-bottom.html',
      '/pages/navbar-fixed.html',
      '/pages/navbar-static.html',
      '/pages/navbars-drawer.html',
      '/pages/navbars.html',
      '/pages/print.html',
      '/pages/sidebars.html',
      '/pages/sign-in.html',
      '/pages/starter-template.html',
      '/pages/states.html',
      '/pages/stress-narrow.html',
      '/pages/stress-text.html',
      '/pages/theme-matrix.html',
      '/pages/utilities-only.html',
      '/screens/authentication.html',
      '/screens/cards.html',
      '/screens/dashboard.html',
      '/screens/forms.html',
      '/screens/login-01.html',
      '/screens/login-02.html',
      '/screens/login-03.html',
      '/screens/login-04.html',
      '/screens/login-05.html',
      '/screens/onboarding.html',
      '/screens/playground.html',
      '/screens/signup-01.html',
      '/screens/signup-02.html',
      '/screens/signup-03.html',
      '/screens/signup-04.html',
      '/screens/signup-05.html',
      '/screens/tasks.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #00b15a',
    themes: ['dark'],
    pages: [
      '/kitchen-sink/components-card.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #00b15a',
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-carousel.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-progress.html',
      '/kitchen-sink/customize-components.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/color-modes.html',
      '/pages/custom-property-prefix.html',
      '/pages/focus.html',
      '/pages/js-api.html',
      '/pages/print.html',
      '/pages/states.html',
      '/pages/sticky-footer-navbar.html',
      '/pages/theme-matrix.html',
      '/pages/utility-api.html',
      '/screens/settings.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #e62845',
    themes: ['dark'],
    pages: [
      '/kitchen-sink/components-card.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #e62845',
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-progress.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/color-modes.html',
      '/pages/focus.html',
      '/pages/js-api.html',
      '/pages/states.html',
      '/pages/theme-matrix.html',
      '/pages/utility-api.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#006ac9 on #c9eaff',
    // The page shows light and dark examples side by side (`data-bs-theme`),
    // so the light failure happens in both page themes.
    pages: ['/kitchen-sink/customize-theme.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#a87700 on #f6f7f8',
    themes: ['light'],
    pages: [
      '/kitchen-sink/helpers-stretched-link.html',
      '/pages/theme-matrix.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#8cc9ff on #0087fe',
    pages: ['/kitchen-sink/components-navbar.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #ebe2ff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-scrollspy.html'
    ],
    issue: 253
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #f1f2f3',
    themes: ['light'],
    pages: [
      '/pages/focus.html',
      '/pages/marketing-product.html'
    ],
    issue: 253
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #f6f7f8',
    themes: ['light'],
    pages: [
      '/kitchen-sink/helpers-stretched-link.html',
      '/pages/blog.html',
      '/pages/checkout.html',
      '/pages/focus.html',
      '/pages/navbars.html',
      '/pages/states.html',
      '/pages/stress-narrow.html',
      '/screens/login-03.html',
      '/screens/login-04.html',
      '/screens/signup-03.html',
      '/screens/signup-04.html'
    ],
    issue: 253
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #ffffff',
    themes: ['light'],
    pages: [
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/components-scrollspy.html',
      '/kitchen-sink/components-stepper.html',
      '/kitchen-sink/components-tab.html',
      '/kitchen-sink/components-tooltip.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/helpers-focus-ring.html',
      '/kitchen-sink/helpers-icon-link.html',
      '/kitchen-sink/helpers-stretched-link.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-link.html',
      '/kitchen-sink/utilities-pointer-events.html',
      '/kitchen-sink/utilities-text-decoration.html',
      '/pages/album.html',
      '/pages/blog.html',
      '/pages/buttons.html',
      '/pages/carousel.html',
      '/pages/cheatsheet.html',
      '/pages/color-modes.html',
      '/pages/compositions.html',
      '/pages/custom-property-prefix.html',
      '/pages/drawer-navbar.html',
      '/pages/features.html',
      '/pages/focus.html',
      '/pages/forced-colors.html',
      '/pages/icons.html',
      '/pages/js-api.html',
      '/pages/masonry.html',
      '/pages/navbars-drawer.html',
      '/pages/reboot-only.html',
      '/pages/starter-template.html',
      '/pages/states.html',
      '/pages/sticky-footer-navbar.html',
      '/pages/sticky-footer.html',
      '/pages/stress-text.html',
      '/pages/theme-matrix.html',
      '/pages/utility-api.html',
      '/screens/authentication.html',
      '/screens/forms.html',
      '/screens/login-01.html',
      '/screens/login-02.html',
      '/screens/login-03.html',
      '/screens/login-04.html',
      '/screens/login-05.html',
      '/screens/onboarding.html',
      '/screens/products.html',
      '/screens/signup-01.html',
      '/screens/signup-02.html',
      '/screens/signup-03.html',
      '/screens/signup-04.html',
      '/screens/signup-05.html'
    ],
    issue: 253
  },
  {
    // The page shows a light column in a dark page and the other way round,
    // so each theme's failures happen in both.
    rule: 'color-contrast',
    colors: '#0087fe on #ffffff',
    pages: ['/pages/elements.html'],
    issue: 253
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #06080a',
    configs: ['gray-cool'],
    pages: ['/pages/elements.html'],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #0a0705',
    configs: ['gray-warm'],
    pages: ['/pages/elements.html'],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #0070fa',
    pages: [
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/pages/forced-colors.html',
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #dc0028',
    pages: [
      '/kitchen-sink/components-button-group.html',
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #00a03d',
    pages: [
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#e33c4e on #360309',
    themes: ['dark'],
    pages: [
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#7b858e on #2d3136',
    themes: ['dark'],
    pages: [
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#007e2e on #cff1dd',
    themes: ['light'],
    pages: [
      '/pages/states.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#007dbc on #cbf2ff',
    themes: ['light'],
    pages: [
      '/pages/states.html'
    ],
    issue: 183
  },
  {
    rule: 'scrollable-region-focusable',
    target: /\.carousel-inner/,
    pages: [
      '/kitchen-sink/components-carousel.html',
      '/pages/cheatsheet.html',
      '/pages/js-api.html'
    ],
    issue: 255
  },
  {
    rule: 'target-size',
    target: /\[data-bs-slide-to=/,
    pages: [
      '/kitchen-sink/components-carousel.html',
      '/pages/carousel.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html'
    ],
    issue: 255
  },
  {
    rule: 'link-name',
    pages: [
      '/kitchen-sink/components-breadcrumb.html'
    ],
    issue: 256
  },
  {
    rule: 'aria-allowed-attr',
    target: /^#(overlay-datepicker|[\w-]+-datepicker|datepicker\w+|birthday)$/,
    pages: [
      '/kitchen-sink/forms-datepicker.html',
      '/pages/color-modes.html',
      '/screens/onboarding.html'
    ],
    issue: 511
  },
  {
    rule: 'color-contrast',
    target: /\.sidebar|^\.active$/,
    colors: '#2470dc on #171a1d',
    themes: ['dark'],
    pages: [
      '/pages/dashboard.html'
    ],
    reason: 'pages/dashboard.css hard-codes the active link color of Bootstrap 5\'s dashboard example'
  },
  {
    rule: 'color-contrast',
    target: /\.sidebar|^\.active$/,
    colors: '#2470dc on #f1f2f3',
    themes: ['light'],
    pages: [
      '/pages/dashboard.html'
    ],
    reason: 'pages/dashboard.css hard-codes the active link color of Bootstrap 5\'s dashboard example'
  },
  {
    rule: 'color-contrast',
    target: /\.disabled > \.page-link/,
    colors: '#77828c on #171a1d',
    themes: ['dark'],
    pages: [
      '/kitchen-sink/components-pagination.html'
    ],
    reason: 'disabled pagination link: WCAG 1.4.3 exempts inactive controls, and the docs markup has no aria-disabled for axe to see'
  },
  {
    rule: 'color-contrast',
    target: /^#case-/,
    colors: '#f1f2f3 on #0087fe',
    themes: ['dark'],
    pages: [
      '/pages/utility-api.html'
    ],
    reason: 'check page sample: it tests which background applies, the body text on a primary fill is incidental'
  },
  {
    rule: 'color-contrast',
    target: /^\.bg-(success\.p-2|opacity-\d+)/,
    themes: ['dark'],
    pages: ['/kitchen-sink/utilities-background.html'],
    issue: 576
  },
  {
    rule: 'color-contrast',
    target: /\.bg-muted-(primary|accent|success|danger|warning|info|secondary)\b/,
    pages: ['/kitchen-sink/utilities-background.html'],
    issue: 277
  },
  {
    rule: 'color-contrast',
    target: /\.bg-muted-inverse\b/,
    themes: ['dark'],
    pages: ['/kitchen-sink/utilities-background.html'],
    issue: 276
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #abb2b8',
    themes: ['dark'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    issue: 276
  },
  {
    rule: 'color-contrast',
    colors: '#808080 on #ffffff',
    pages: ['/kitchen-sink/content-reboot.html'],
    issue: 573
  },
  {
    rule: 'frame-title',
    pages: ['/kitchen-sink/content-reboot.html'],
    issue: 573
  },
  {
    rule: 'color-contrast',
    target: /\.(fg-opacity|link)-[1-9]0\b/,
    pages: [
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-link.html'
    ],
    reason: 'opacity utilities docs: the examples step text and links from 10% to 90% opacity to show the scale, so most steps are under 4.5:1 on purpose'
  },
  {
    rule: 'color-contrast',
    target: /^\.fg-4$/,
    pages: ['/kitchen-sink/utilities-colors.html'],
    reason: 'colors docs: `fg-4` is the faintest text tone, the one Bootstrap uses for disabled nav links, breadcrumb dividers and disabled datepicker days, which WCAG 1.4.3 exempts, so it\'s under 4.5:1 by design'
  },
  // .card-footer keeps the card text color on the theme fill (#587).
  // Violations of one config only, beyond what it inherits from the default
  // config's entries (A11Y_CONFIGS=all).
  {
    rule: 'color-contrast',
    colors: '#006ac9 on #c9eaff',
    themes: ['light'],
    configs: [
      'breakpoints-custom',
      'root-62-5'
    ],
    pages: ['/kitchen-sink/components-stepper.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008c45 on #cff1dd',
    themes: ['light'],
    configs: ['breakpoints-custom'],
    pages: ['/kitchen-sink/components-stepper.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #0087fe',
    configs: ['no-gradients'],
    pages: [
      '/kitchen-sink/components-nav-overflow.html',
      '/kitchen-sink/components-nav.html',
      '/pages/compositions.html',
      '/pages/list-groups.html',
      '/screens/mail.html'
    ],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #e62845',
    configs: ['breakpoints-custom', 'prefix-none', 'prefix-x'],
    pages: ['/pages/custom-property-prefix.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #00b15a',
    themes: ['light'],
    configs: ['shadcn'],
    pages: ['/kitchen-sink/components-card.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #ffffff',
    themes: ['light'],
    configs: ['brand'],
    pages: [
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/marketing-pricing.html',
      '/pages/marketing-product.html',
      '/pages/states.html'
    ],
    issue: 253
  },
  {
    rule: 'color-contrast',
    colors: '#171a1d on #000000',
    themes: ['light'],
    configs: ['brand'],
    pages: ['/pages/heroes.html'],
    reason: 'brand config: it removes the `secondary` and `info` themes, so the dark hero\'s `fg-secondary` text and its `theme-info` and `theme-secondary` buttons lose their color and fall back to the page\'s dark text on the black section (see its README)'
  },
  {
    rule: 'target-size',
    configs: ['compact'],
    pages: [
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/content-reboot.html',
      '/pages/blog.html',
      '/pages/cheatsheet.html',
      '/pages/compositions.html',
      '/pages/elements.html',
      '/pages/marketing-product.html'
    ],
    reason: 'compact config: its denser controls, pagination and link lists go under WCAG 2.2\'s 24px target size on purpose'
  },
  {
    // The pagination's third link is 24px wide on macOS fonts and under it on
    // Linux, so the entry only expects it there.
    rule: 'target-size',
    configs: ['compact'],
    platforms: ['linux'],
    pages: ['/screens/products.html'],
    reason: 'compact config: its denser pagination goes under WCAG 2.2\'s 24px target size on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #06080a',
    themes: ['dark'],
    configs: ['gray-cool'],
    pages: [
      '/kitchen-sink/components-breadcrumb.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-placeholder.html',
      '/kitchen-sink/components-stepper.html',
      '/kitchen-sink/components-tooltip.html',
      '/kitchen-sink/content-images.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/content-typography.html',
      '/kitchen-sink/forms-combobox.html',
      '/kitchen-sink/forms-datepicker.html',
      '/kitchen-sink/forms-field.html',
      '/kitchen-sink/forms-password-strength.html',
      '/kitchen-sink/utilities-colors.html',
      '/pages/cheatsheet.html',
      '/pages/js-api.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/dashboard.html',
      '/screens/forms.html',
      '/screens/kanban.html',
      '/screens/music.html',
      '/screens/onboarding.html',
      '/screens/playground.html',
      '/screens/products.html',
      '/screens/settings.html',
      '/screens/tasks.html'
    ],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #0b0f12',
    themes: ['dark'],
    configs: ['gray-cool'],
    pages: [
      '/kitchen-sink/components-toasts.html',
      '/kitchen-sink/customize-theme.html',
      '/pages/breadcrumbs.html',
      '/pages/cheatsheet.html',
      '/pages/compositions.html',
      '/pages/icons.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/dashboard.html'
    ],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#828e9b on #252b32',
    themes: ['dark'],
    configs: ['gray-cool'],
    pages: [
      '/kitchen-sink/components-accordion.html',
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/components-stepper.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/jumbotron.html',
      '/pages/states.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/kanban.html',
      '/screens/mail.html',
      '/screens/playground.html',
      '/screens/products.html',
      '/screens/tasks.html'
    ],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#828e9b on #252b32',
    themes: ['light'],
    configs: ['gray-cool'],
    // The page's dark example (`data-bs-theme="dark"`) shows it in a light page.
    pages: ['/kitchen-sink/customize-theme.html'],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #0a0705',
    themes: ['dark'],
    configs: ['gray-warm'],
    pages: [
      '/kitchen-sink/components-breadcrumb.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/components-placeholder.html',
      '/kitchen-sink/components-stepper.html',
      '/kitchen-sink/components-tooltip.html',
      '/kitchen-sink/content-images.html',
      '/kitchen-sink/content-reboot.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/content-typography.html',
      '/kitchen-sink/forms-combobox.html',
      '/kitchen-sink/forms-datepicker.html',
      '/kitchen-sink/forms-field.html',
      '/kitchen-sink/forms-password-strength.html',
      '/kitchen-sink/utilities-colors.html',
      '/pages/cheatsheet.html',
      '/pages/js-api.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/dashboard.html',
      '/screens/forms.html',
      '/screens/kanban.html',
      '/screens/music.html',
      '/screens/onboarding.html',
      '/screens/playground.html',
      '/screens/products.html',
      '/screens/settings.html',
      '/screens/tasks.html'
    ],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #0b0f12',
    themes: ['light'],
    configs: ['gray-cool'],
    pages: ['/kitchen-sink/components-toasts.html'],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose, here on the dark toasts of the light page'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #110d0a',
    themes: ['dark'],
    configs: ['gray-warm'],
    pages: [
      '/kitchen-sink/components-toasts.html',
      '/kitchen-sink/customize-theme.html',
      '/pages/breadcrumbs.html',
      '/pages/cheatsheet.html',
      '/pages/compositions.html',
      '/pages/icons.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/dashboard.html'
    ],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#98897e on #302923',
    themes: ['dark'],
    configs: ['gray-warm'],
    pages: [
      '/kitchen-sink/components-accordion.html',
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/components-stepper.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/jumbotron.html',
      '/pages/states.html',
      '/pages/theme-matrix.html',
      '/screens/cards.html',
      '/screens/kanban.html',
      '/screens/mail.html',
      '/screens/playground.html',
      '/screens/products.html',
      '/screens/tasks.html'
    ],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#98897e on #302923',
    themes: ['light'],
    configs: ['gray-warm'],
    // The page's dark example (`data-bs-theme="dark"`) shows it in a light page.
    pages: ['/kitchen-sink/customize-theme.html'],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#007f8d on #c3eef0',
    themes: ['light'],
    configs: ['hue-shift'],
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/components-list-group.html',
      '/kitchen-sink/content-tables.html',
      '/kitchen-sink/customize-components.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/shadow-dom.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#ea7300 on #2d3136',
    themes: ['dark'],
    configs: ['hue-shift'],
    pages: [
      '/pages/focus.html',
      '/pages/marketing-product.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #887700',
    themes: ['dark'],
    configs: ['hue-shift'],
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-toasts.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-margin.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #887700',
    themes: ['light'],
    configs: ['hue-shift'],
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-toasts.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-margin.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #7c6500',
    themes: ['light'],
    configs: ['hue-shift'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #7c6500',
    themes: ['dark'],
    configs: ['hue-shift'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#007284 on #c3eef0',
    themes: ['light'],
    configs: ['hue-shift'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#dc5300 on #340900',
    themes: ['dark'],
    configs: ['hue-shift'],
    pages: [
      '/pages/forced-colors.html',
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#19191d on #6159e1',
    themes: ['dark'],
    configs: ['mono'],
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-progress.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/headers.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#19191d on #6159e1',
    themes: ['light'],
    configs: ['mono'],
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button-group.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-card.html',
      '/kitchen-sink/components-progress.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-colors.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/buttons.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/headers.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#7b7dea on #303036',
    themes: ['dark'],
    configs: ['mono'],
    pages: [
      '/pages/focus.html',
      '/pages/marketing-product.html'
    ],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#141419 on #533dde',
    themes: ['light'],
    configs: ['mono'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#141419 on #533dde',
    themes: ['dark'],
    configs: ['mono'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#6865e2 on #110f35',
    themes: ['dark'],
    configs: ['mono'],
    pages: [
      '/pages/forced-colors.html',
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'color-contrast',
    colors: '#6a6ccc on #090a0c',
    themes: ['dark'],
    configs: ['mono'],
    pages: [
      '/pages/states.html'
    ],
    issue: 254
  },
  {
    rule: 'target-size',
    configs: ['root-62-5'],
    pages: [
      '/pages/dashboard.html',
      '/pages/focus.html',
      '/screens/cards.html'
    ],
    reason: 'root-62-5 config: checks, radios, switches and pages/dashboard.css size themselves in `rem`, so a 62.5% root shrinks them under the 24px target size (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#737373 on #ededed',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/kitchen-sink/components-pagination.html',
      '/pages/cheatsheet.html',
      '/screens/cards.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    colors: '#737373 on #f5f5f5',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/forms-field.html',
      '/pages/breadcrumbs.html',
      '/pages/cheatsheet.html',
      '/pages/icons.html',
      '/screens/dashboard.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    colors: '#e7000b on #fde6e7',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/kitchen-sink/components-alert.html',
      '/kitchen-sink/components-badge.html',
      '/kitchen-sink/components-button.html',
      '/kitchen-sink/components-chips.html',
      '/kitchen-sink/customize-components.html',
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-background.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/shadow-dom.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    colors: '#e7000b on #fde5e7',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/kitchen-sink/components-avatar.html',
      '/kitchen-sink/components-list-group.html',
      '/pages/cheatsheet.html',
      '/pages/focus.html',
      '/pages/states.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    target: /\.chip\[data-focus="combobox-control-chip-danger"\]$/,
    themes: ['dark'],
    configs: ['shadcn'],
    pages: ['/pages/focus.html'],
    reason: 'shadcn config: shadcn/ui\'s own destructive color, under 4.5:1 on the danger chip\'s background in dark'
  },
  {
    rule: 'color-contrast',
    colors: '#a87700 on #f5eae6',
    themes: ['light'],
    configs: ['material'],
    pages: ['/pages/states.html'],
    reason: 'material config: Bootstrap\'s warning and info text, which Material has no role for, over Material\'s 10% pressed state layer. The same text passes on the plain surface'
  },
  {
    rule: 'color-contrast',
    colors: '#008ec4 on #e5edf9',
    themes: ['light'],
    configs: ['material'],
    pages: ['/pages/states.html'],
    reason: 'material config: Bootstrap\'s warning and info text, which Material has no role for, over Material\'s 10% pressed state layer. The same text passes on the plain surface'
  },
  {
    rule: 'target-size',
    configs: ['shadcn'],
    pages: ['/screens/cards.html'],
    reason: 'shadcn config: shadcn/ui\'s 16px checks and radios, closer together than WCAG 2.2\'s 24px target size allows'
  },
  {
    rule: 'color-contrast',
    target: /^\.bg-(success\.p-2|opacity-\d+)/,
    themes: ['light'],
    configs: ['high-contrast', 'mono', 'primer'],
    pages: ['/kitchen-sink/utilities-background.html'],
    issue: 576
  },
  {
    rule: 'color-contrast',
    target: /\.nav-pills > \.active\.nav-link/,
    configs: ['shadcn', 'material', 'primer'],
    pages: ['/kitchen-sink/components-navbar.html'],
    issue: 579
  },
  {
    rule: 'color-contrast',
    target: /^\.bg-[23] > div:nth-child\(\d+\) > /,
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/pages/focus.html'],
    reason: 'primer config: Primer\'s own dark text colors (--fgColor-accent, -success, -danger, -done, -attention and -muted) over its translucent muted backgrounds and its control hover and active surfaces (--bg-2, --bg-3), under 4.5:1. The same text passes on the page background'
  },
  {
    rule: 'color-contrast',
    target: /^\.theme-(accent|secondary) > t[dh]/,
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/kitchen-sink/content-tables.html'],
    reason: 'primer config: Primer\'s dark --fgColor-done and --fgColor-muted over its translucent --bgColor-done-muted and --bgColor-neutral-muted, as the table rows mix them, under 4.5:1'
  },
  {
    rule: 'color-contrast',
    colors: '#3fb950 on #363d35',
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/kitchen-sink/utilities-z-index.html'],
    reason: 'primer config: Primer\'s dark --fgColor-success over the docs example\'s stacked translucent boxes, under 4.5:1'
  },
  {
    rule: 'color-contrast',
    colors: '#137cef on #111d2e',
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/pages/forced-colors.html', '/pages/states.html'],
    reason: 'primer config: Bootstrap\'s pressed text button darkens Primer\'s dark --fgColor-accent, which lands under 4.5:1 on --bgColor-accent-muted'
  },
  {
    rule: 'color-contrast',
    colors: '#9960ed on #252139',
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/pages/states.html'],
    reason: 'primer config: Bootstrap\'s pressed text button darkens Primer\'s dark --fgColor-done, which lands under 4.5:1 on --bgColor-done-muted'
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #7c37e0',
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/pages/states.html'],
    reason: 'primer config: Bootstrap\'s pressed state darkens Primer\'s dark --bgColor-done-emphasis under the white text, below 4.5:1'
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #925700',
    themes: ['dark'],
    configs: ['primer'],
    pages: ['/pages/states.html'],
    reason: 'primer config: Bootstrap\'s pressed state darkens Primer\'s dark --bgColor-attention-emphasis under the white text, below 4.5:1'
  },
  {
    rule: 'target-size',
    configs: ['primer'],
    pages: [
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/content-reboot.html',
      '/pages/blog.html',
      '/pages/cheatsheet.html',
      '/pages/checkout.html',
      '/pages/elements.html',
      '/pages/marketing-product.html',
      '/pages/stress-narrow.html',
      '/screens/cards.html'
    ],
    reason: 'primer config: Primer\'s 16px checkboxes and radios, its 28px small controls and its 14px body text, whose one-line links and summaries go under WCAG 2.2\'s 24px target size'
  },
  {
    rule: 'color-contrast',
    target: /\.nav-pills > \.active\.nav-link/,
    themes: ['dark'],
    configs: ['no-gradients'],
    pages: ['/kitchen-sink/components-navbar.html'],
    issue: 579
  },
  {
    rule: 'color-contrast',
    colors: '#e7000b on #facfd1',
    themes: ['light'],
    configs: ['shadcn'],
    pages: ['/kitchen-sink/content-tables.html'],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    colors: '#ff6467 on #622a2b',
    themes: ['dark'],
    configs: ['shadcn'],
    pages: ['/kitchen-sink/content-tables.html'],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    configs: ['color-modes-custom'],
    pages: ['/kitchen-sink/customize-color-modes.html'],
    reason: 'color-modes-custom config: it defines the docs\' `blue` mode as is, so the page\'s `data-bs-theme="blue"` example gets its colors, white text and buttons on blues under 4.5:1'
  },
  {
    rule: 'scrollable-region-focusable',
    target: /\.table-responsive$/,
    configs: ['breakpoints-custom'],
    pages: ['/kitchen-sink/content-tables.html'],
    issue: 578
  },
  {
    rule: 'scrollable-region-focusable',
    target: /^\.overflow-x-auto$/,
    configs: ['spacious'],
    pages: ['/kitchen-sink/layout-css-grid.html'],
    issue: 578
  },
  // pages/theme-matrix.html under the configs that change the theme colors.
  {
    rule: 'color-contrast',
    colors: '#ffffff on #009690',
    themes: ['light', 'dark'],
    configs: ['brand'],
    pages: ['/pages/theme-matrix.html'],
    reason: 'brand config: its `brand` and `tertiary` themes set white `contrast` text, under 4.5:1 on their teal and pink fills (see its main.scss)'
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #e12871',
    themes: ['light', 'dark'],
    configs: ['brand'],
    pages: ['/pages/theme-matrix.html'],
    reason: 'brand config: its `brand` and `tertiary` themes set white `contrast` text, under 4.5:1 on their teal and pink fills (see its main.scss)'
  },
  {
    rule: 'color-contrast',
    colors: '#007f8d on #f6f7f8',
    themes: ['light'],
    configs: ['hue-shift'],
    pages: ['/pages/theme-matrix.html'],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'color-contrast',
    colors: '#e7000b on #f5f5f5',
    themes: ['light'],
    configs: ['shadcn'],
    pages: ['/pages/theme-matrix.html'],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },

  // Open overlays (overlays.spec.js)
  {
    rule: 'color-contrast',
    colors: '#ffffff on #0087fe',
    state: 'open',
    pages: [
      '/kitchen-sink/components-dialog.html',
      '/kitchen-sink/components-menu.html',
      '/kitchen-sink/customize-color-modes.html',
      '/pages/compositions.html',
      '/pages/headers.html',
      '/screens/cards.html',
      '/screens/dashboard.html',
      '/screens/playground.html'
    ],
    issue: 183
  },
  {
    rule: 'aria-input-field-name',
    state: 'open',
    pages: [
      '/kitchen-sink/forms-combobox.html',
      '/kitchen-sink/forms-field.html',
      '/pages/js-api.html',
      '/screens/cards.html',
      '/screens/dashboard.html',
      '/screens/playground.html'
    ],
    issue: 512
  },
  {
    rule: 'aria-required-children',
    state: 'open',
    pages: [
      '/kitchen-sink/forms-combobox.html',
      '/screens/playground.html'
    ],
    issue: 513
  },
  {
    rule: 'color-contrast',
    colors: '#ffffff on #339ffe',
    themes: ['light'],
    state: 'open',
    pages: ['/kitchen-sink/components-menu.html'],
    issue: 389
  },
  {
    rule: 'color-contrast',
    colors: '#009bf3 on #e5e6e7',
    themes: ['dark'],
    state: 'open',
    pages: ['/kitchen-sink/components-tooltip.html'],
    issue: 266
  },
  {
    rule: 'scrollable-region-focusable',
    target: /#scrollableBodyDialog/,
    state: 'open',
    pages: ['/kitchen-sink/components-dialog.html'],
    issue: 267
  },
  // pages/focus.html puts every theme's text colors on bg-1 to bg-3 too.
  {
    rule: 'color-contrast',
    target: /^\.bg-[123] .*data-focus="btn-(outline|text|link|check)-(primary|accent|success|danger|warning|info)"/,
    pages: ['/pages/focus.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#0087fe on #e2e5e7',
    themes: ['light'],
    pages: ['/pages/focus.html'],
    issue: 253
  },
  {
    rule: 'color-contrast',
    target: /^\.bg-(primary|accent|success|danger|warning|info|inverse|secondary) /,
    pages: ['/pages/focus.html'],
    reason: 'pages/focus.html puts components on solid fills for their focus rings, a pairing their text colors aren\'t meant for'
  },
  {
    rule: 'color-contrast',
    target: /data-focus="(btn-subtle|list-group-action|chip-input)-danger"/,
    configs: ['shadcn'],
    pages: ['/pages/focus.html'],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'color-contrast',
    colors: '#de0000 on #fde5e7',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/pages/states.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  // The focus ring check (focus.spec.js): `target` matches `<surface>
  // <component>`, as pages/focus.html names them.
  {
    rule: 'focus-appearance',
    target: / btn-close$/,
    pages: ['/pages/focus.html'],
    issue: 271
  },
  {
    rule: 'focus-appearance',
    target: / ((menu-item|list-group-action)(-\w+)?|(card-stretched-)?link)$/,
    pages: ['/pages/focus.html'],
    issue: 272
  },
  {
    rule: 'focus-appearance',
    target: / carousel-indicator(-active)?$/,
    pages: ['/pages/focus.html'],
    issue: 274
  },
  {
    rule: 'focus-appearance',
    target: / range$/,
    pages: ['/pages/focus.html'],
    reason: 'the ring surrounds the thumb, a sub-component that the check can\'t measure apart from the track'
  },
  // Every component that draws Bootstrap's ring, which fails on most surfaces
  // in light mode and on many in dark mode: one entry covers them all, and
  // the visual captures (tests/visual/focus.spec.js) show any change to a
  // ring.
  {
    rule: 'focus-appearance',
    target: / (?!(menu-item|list-group-action|carousel-indicator)(-|$)|(btn-close|(card-stretched-)?link|range)$)/,
    pages: ['/pages/focus.html'],
    issue: 270
  },
  // The Tab walk (tab-walk.spec.js): `target` matches the stop's selector,
  // and `dirs` limits an entry to `ltr` or `rtl`.
  // The docs' Ghost example wraps the input in a plain div.border, and
  // .form-ghost draws no ring of its own.
  {
    rule: 'focus-not-visible',
    target: /^#exampleGhostInput$/,
    pages: ['/kitchen-sink/forms-form-control.html'],
    issue: 380
  },
  // A frame takes the focus before its content does.
  {
    rule: 'focus-not-visible',
    target: /iframe\.pg-narrow-frame$/,
    pages: ['/pages/stress-narrow.html'],
    reason: 'not a bug: the Tab walk stops on each frame, which draws no ring of its own, then moves into the page it shows'
  },
  {
    rule: 'focus-not-visible',
    target: /^iframe\.w-100/,
    pages: ['/kitchen-sink/content-reboot.html', '/kitchen-sink/utilities-aspect-ratio.html'],
    reason: 'not a bug: the Tab walk stops on each frame, which draws no ring of its own, then moves into the page it shows'
  },
  {
    rule: 'hidden-stop',
    target: /^iframe\.w-100:nth-child\(3\)$/,
    pages: ['/kitchen-sink/content-reboot.html'],
    reason: 'not a bug: Chromium doesn\'t scroll the page when Tab moves focus into a frame, so the third frame of the iframe color-scheme example, below the fold, gets focus off screen'
  },
  // The walk allows 20 stops it didn't predict before it calls a trap, and the
  // datepicker popups that focus opens on the docs page add 55.
  {
    rule: 'keyboard-trap',
    target: /\.vc-/,
    pages: ['/kitchen-sink/forms-datepicker.html'],
    reason: 'not a trap: an input datepicker that opens on focus puts its popup\'s five controls after the input in the Tab order, so the 11 on the docs page add 55 stops, and Tab still leaves the page'
  },
  {
    rule: 'keyboard-trap',
    target: /\.vc-/,
    pages: ['/pages/color-modes.html'],
    reason: 'not a trap: the page has an input datepicker that opens on focus in the overlays row and in each nested color mode context, and each popup puts its five controls after its input in the Tab order, so Tab still leaves the page'
  },
  {
    rule: 'keyboard-trap',
    target: /^#m-|\.vc-/,
    pages: ['/pages/forms-matrix.html'],
    reason: 'not a trap: every input datepicker that opens on focus puts its popup\'s controls after the input in the Tab order, so the matrix\'s datepicker cells add stops, and Tab still leaves the page'
  },
  // The pairing contrast check (contrast.spec.js): `target` matches the
  // pairing or component as pages/contrast.html names them (`primary fg on
  // bg-subtle`, `btn-solid primary`), `themes` its color modes.
  {
    rule: 'pairing-contrast',
    target: /^((primary|success|danger) contrast on (bg|base)|(btn-solid|badge) (primary|success|danger)|list-group-item-active)$/,
    pages: ['/pages/contrast.html'],
    issue: 183
  },
  {
    rule: 'pairing-contrast',
    target: /^((primary|success|warning|info) fg on bg-subtle|(success|warning|info) fg on bg-body|(btn-outline|btn-text|btn-link|badge-outline) (success|warning|info)|(btn-subtle|badge-subtle|alert|table) (primary|success|warning|info))$/,
    themes: ['light'],
    pages: ['/pages/contrast.html'],
    issue: 183
  },
  {
    rule: 'pairing-contrast',
    target: /^link$/,
    themes: ['light'],
    pages: ['/pages/contrast.html'],
    issue: 253
  },
  {
    rule: 'pairing-contrast',
    target: /^inverse (fg|fg-emphasis) on bg-muted$/,
    themes: ['dark'],
    pages: ['/pages/contrast.html'],
    issue: 276
  },
  {
    rule: 'pairing-contrast',
    target: /^(primary|accent|success|danger|warning|info) fg on bg-muted$/,
    themes: ['light'],
    pages: ['/pages/contrast.html'],
    issue: 277
  },
  {
    rule: 'pairing-contrast',
    target: /^(danger|secondary) fg on bg-muted$/,
    themes: ['dark'],
    pages: ['/pages/contrast.html'],
    issue: 277
  },
  {
    rule: 'pairing-contrast',
    target: /^((brand|tertiary) contrast on (bg|base)|(btn-solid|badge) (brand|tertiary))$/,
    configs: ['brand'],
    pages: ['/pages/contrast.html'],
    reason: 'brand config: white `contrast` on its teal and pink `bg`, as Bootstrap\'s own `primary`, `success` and `danger` have (#183)'
  },
  {
    rule: 'pairing-contrast',
    target: /^(brand|tertiary) fg on bg-muted$/,
    configs: ['brand'],
    pages: ['/pages/contrast.html'],
    issue: 277
  },
  {
    rule: 'pairing-contrast',
    target: /^(secondary fg on bg-subtle|fg-3 on bg-(body|1)|(btn-subtle|badge-subtle|alert|table) secondary|form-control::placeholder)$/,
    themes: ['dark'],
    configs: ['gray-cool', 'gray-warm'],
    pages: ['/pages/contrast.html'],
    reason: 'gray-cool and gray-warm configs: their `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'pairing-contrast',
    target: /^secondary contrast on base$/,
    themes: ['light'],
    configs: ['high-contrast'],
    pages: ['/pages/contrast.html'],
    reason: 'high-contrast config: `secondary`\'s `base` stays `--gray-700` while its light `contrast` is black; nothing draws `contrast` on `base` (#278)'
  },
  {
    rule: 'pairing-contrast',
    target: /^(accent contrast on (bg|base)|(btn-solid|badge) accent|danger fg on bg-subtle|(btn-subtle|badge-subtle|alert|table) danger|primary fg on bg-muted)$/,
    configs: ['hue-shift'],
    pages: ['/pages/contrast.html'],
    reason: 'hue-shift config: every hue rotated 180° with the theme maps\' fixed `contrast` keys, whose WCAG ratios move with the hue (see its README)'
  },
  {
    rule: 'pairing-contrast',
    target: /^((warning|info) contrast on (bg|base)|(btn-solid|badge) (warning|info))$/,
    configs: ['mono'],
    pages: ['/pages/contrast.html'],
    reason: 'mono config: one base color for every hue, with the fixed `contrast` keys under 4.5:1 on it (see its README)'
  },
  {
    rule: 'pairing-contrast',
    target: /^(primary|success|warning|info) fg on bg-muted$/,
    themes: ['dark'],
    configs: ['mono'],
    pages: ['/pages/contrast.html'],
    issue: 277
  },
  {
    rule: 'pairing-contrast',
    target: /^(danger fg on bg-subtle|(btn-subtle|badge-subtle|alert|table) danger|fg-3 on bg-1)$/,
    themes: ['light'],
    configs: ['shadcn'],
    pages: ['/pages/contrast.html'],
    reason: 'shadcn config: shadcn/ui\'s own neutral and destructive colors, under 4.5:1 in these pairings'
  },
  {
    rule: 'landmark-unique',
    state: 'best-practice',
    pages: [
      '/kitchen-sink/components-breadcrumb.html',
      '/kitchen-sink/components-nav.html',
      '/kitchen-sink/components-navbar.html',
      '/kitchen-sink/components-pagination.html',
      '/kitchen-sink/components-scrollspy.html'
    ],
    issue: 375
  },
  {
    rule: 'heading-order',
    state: 'best-practice',
    pages: [
      '/kitchen-sink/components-carousel.html'
    ],
    issue: 376
  },
  {
    rule: 'heading-order',
    state: 'best-practice',
    pages: ['/pages/dialogs.html'],
    reason: 'Bootstrap\'s dialogs example: four static dialogs shown one under the other, each with its own heading outline (a title, then h5 and h6 headings), and the page has no h1 of its own'
  },
  {
    rule: 'landmark-unique',
    state: 'best-practice',
    pages: ['/pages/menus.html'],
    reason: 'Bootstrap\'s menus example: the same two-column menu shown twice, in light and in dark, so its navigation landmarks repeat'
  },
  {
    rule: 'color-contrast',
    target: /\.form-checked-content/,
    pages: ['/pages/list-groups.html'],
    reason: 'Bootstrap\'s list groups example: a checked task is dimmed to half opacity on purpose, to look done'
  },
  {
    rule: 'landmark-unique',
    state: 'best-practice',
    pages: ['/pages/headers.html'],
    reason: 'Bootstrap\'s headers example: eight headers stacked on one page, and the search forms of four of them repeat the same search landmark'
  },
  {
    rule: 'reflow',
    target: /^dialog\.dialog\.dialog-example/,
    pages: ['/pages/dialogs.html'],
    reason: 'Bootstrap\'s dialogs example built for a desktop width: static dialogs 340px wide inside a padded column, 32px wider than a 320px viewport'
  },
  {
    rule: 'resize-text',
    target: /div\.pe-3\.py-2$/,
    pages: ['/pages/menus.html'],
    reason: 'Bootstrap\'s menus example: the mega menu switches to its two columns from the `lg` breakpoint, in px, so at 200% text the second column runs past the viewport'
  },
  {
    rule: 'reflow',
    target: /^#(images|list-groups(-\d)?|kitchen-sink|custom-css|translucent-cards(-\d)?) (div\.card|ul\.list-group)/,
    pages: ['/kitchen-sink/components-card.html'],
    reason: 'docs examples built for a desktop width: `width: 18rem` cards and list groups, 5px wider than a 320px viewport with the example\'s padding'
  },
  {
    rule: 'reflow',
    target: /^#(example|multiple-toggles-and-targets) p\.d-inline-flex/,
    pages: ['/kitchen-sink/components-collapse.html'],
    reason: 'docs examples built for a desktop width: a `d-inline-flex` row of toggle buttons that can\'t wrap'
  },
  {
    rule: 'reflow',
    target: /^#(variants|forms) div\.menu\.show\.position-static/,
    pages: ['/kitchen-sink/components-menu.html'],
    reason: 'docs examples built for a desktop width: static menus shown side by side in an `hstack`'
  },
  {
    rule: 'reflow',
    target: /^#complex-2 li\.stepper-item/,
    pages: ['/kitchen-sink/components-stepper.html'],
    reason: 'docs example built for a desktop width: `.stepper-horizontal` without its responsive `md:` form keeps its steps in one row'
  },
  {
    rule: 'reflow',
    target: /^#dividers div\.btn-group\.btn-group-divider/,
    pages: ['/kitchen-sink/components-button-group.html'],
    reason: 'docs example built for a desktop width: the divider example\'s buttons stay in one row'
  },
  {
    rule: 'reflow',
    target: /^#(example|identifying-the-containing-block) div\.card$/,
    pages: ['/kitchen-sink/helpers-stretched-link.html'],
    reason: 'docs examples built for a desktop width: `width: 18rem` cards, 5px wider than a 320px viewport with the example\'s padding'
  },
  {
    rule: 'reflow',
    target: /^#auto-columns(-2)? div$/,
    pages: ['/kitchen-sink/layout-css-grid.html'],
    reason: 'docs examples built for a desktop width: 12 auto `.grid` columns, whose 11 gaps and digits are wider than a 320px viewport'
  },
  {
    rule: 'reflow',
    target: /^#(column-counts-[23]|fill-columns) div/,
    pages: ['/kitchen-sink/utilities-grid.html'],
    reason: 'docs examples built for a desktop width: four `.grid` columns of the word "Column", which can\'t shrink under it, plus their gaps'
  },
  {
    rule: 'reflow',
    target: /^#(overview|vertical-margin) div\.bd-pattern-diagonal/,
    pages: ['/kitchen-sink/utilities-margin.html'],
    reason: 'docs examples built for a desktop width: `.w-12` boxes side by side in a `d-flex` row that can\'t wrap'
  },
  {
    rule: 'reflow',
    target: /^#(comparison div\.theme-secondary|with-components span\.badge)/,
    pages: ['/kitchen-sink/utilities-theme.html'],
    reason: 'docs examples built for a desktop width: three boxes, then three badges, side by side in `d-flex` rows that can\'t wrap'
  },
  {
    rule: 'reflow',
    target: /^#wrapping div\.w-12/,
    pages: ['/kitchen-sink/utilities-text-wrapping.html'],
    reason: 'the `.text-nowrap` example runs its text past its `.w-12` box on purpose, to show that it doesn\'t wrap'
  },
  {
    rule: 'reflow',
    target: /^#file input$/,
    pages: ['/kitchen-sink/content-reboot.html'],
    reason: 'Reboot docs example: Reboot leaves the native file input unstyled, and Chromium\'s button and file name, with the example\'s padding, are wider than a 320px viewport'
  },
  {
    rule: 'text-spacing',
    target: /dt\.sm:col-3\.text-truncate$/,
    pages: ['/kitchen-sink/content-typography.html'],
    reason: 'the description list example truncates its long term on purpose (`.text-truncate`), so text spacing and 200% text cut more of it'
  },
  {
    rule: 'resize-text',
    target: /dt\.sm:col-3\.text-truncate$/,
    pages: ['/kitchen-sink/content-typography.html'],
    reason: 'the description list example truncates its long term on purpose (`.text-truncate`), so text spacing and 200% text cut more of it'
  },
  {
    rule: 'resize-text',
    target: /li\.nav-item$/,
    pages: ['/kitchen-sink/components-nav-overflow.html'],
    reason: 'not a bug: nav overflow moves the items that don\'t fit into its menu from a ResizeObserver, a frame after the text grows, and the check measures in the same frame, before it runs; once it has, the items fit'
  },
  {
    rule: 'reflow',
    target: /table\.pg-states$/,
    pages: ['/pages/states.html'],
    reason: 'two-dimensional content: the state matrices are tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'resize-text',
    target: /table\.pg-states$/,
    pages: ['/pages/states.html'],
    reason: 'two-dimensional content: the state matrices are tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'reflow',
    target: /table\.pg-matrix$/,
    pages: ['/pages/forms-matrix.html'],
    reason: 'two-dimensional content: the forms matrix is a set of tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'resize-text',
    target: /table\.pg-matrix$/,
    pages: ['/pages/forms-matrix.html'],
    reason: 'two-dimensional content: the forms matrix is a set of tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'reflow',
    target: /^#(mixin-checks|mode-checks|nested-checks) table\.table/,
    pages: ['/pages/color-modes.html'],
    reason: 'two-dimensional content: the check tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'resize-text',
    target: /^#nested-checks table\.table/,
    pages: ['/pages/color-modes.html'],
    reason: 'two-dimensional content: the nested color modes table, one column per overlay, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'reflow',
    target: /^#example-2 table$/,
    platforms: ['darwin'],
    pages: ['/kitchen-sink/utilities-vertical-align.html'],
    reason: 'two-dimensional content: the vertical alignment example\'s table, which WCAG 1.4.10 lets scroll both ways, is 1px wider than a 320px viewport with macOS fonts'
  },
  {
    rule: 'resize-text',
    target: /^#mode-checks table\.table/,
    pages: ['/pages/color-modes.html'],
    reason: 'two-dimensional content: the check tables, which WCAG 1.4.10 lets scroll both ways'
  },
  {
    rule: 'resize-text',
    target: /^#case-container div\.container/,
    pages: ['/pages/grid-only.html'],
    issue: 238
  },
  {
    rule: 'reflow',
    target: /^#case-css-grid div\.g-col-4/,
    pages: ['/pages/grid-only.html'],
    reason: 'the CSS grid check lays 12 `.grid` columns with the config\'s 2rem gap, whose 11 gaps alone are wider than a 320px viewport'
  },
  {
    rule: 'resize-text',
    target: /^#drawer dialog\.drawer/,
    pages: ['/pages/marketing-product.html'],
    reason: 'Bootstrap\'s product example: the navbar expands from the `md` breakpoint, in px, so at 200% text its links are wider than the container'
  },
  {
    rule: 'text-spacing',
    target: /span\.text-truncate$/,
    pages: ['/screens/cards.html'],
    reason: 'application screen ported from shadcn/ui: the navigation cards truncate their labels on purpose (`.text-truncate`), and letter spacing makes more of them reach the limit at 1280px'
  },
  {
    rule: 'resize-text',
    target: /(span\.text-truncate|div\.bg-white\.border\.rounded-7|span\.fw-semibold\.cards-tabular|svg\.bi\.fg-3\.align-self-center)$/,
    pages: ['/screens/cards.html'],
    reason: 'application screen ported from shadcn/ui, laid out for a wide desktop (five columns from 1536px): at 200% text, 1280px keeps the three-column layout its truncated labels, amounts, QR code and icons were sized for'
  },
  {
    rule: 'text-spacing',
    target: /span\.combobox-value/,
    pages: [
      '/screens/cards.html',
      '/screens/dashboard.html'
    ],
    reason: 'a combobox shows its value on one line with an ellipsis, like a native select, so letter spacing cuts a value as long as the control'
  },
  {
    rule: 'text-spacing',
    target: /^#model span\.combobox-value$/,
    pages: ['/screens/playground.html'],
    platforms: ['darwin'],
    reason: 'a combobox shows its value on one line with an ellipsis, like a native select: in macOS fonts, letter spacing makes `text-davinci-003` 153px wide, 3px more than the 200px settings column leaves it, while the Linux runners\' fonts keep it inside'
  },
  {
    rule: 'resize-text',
    target: /span\.combobox-value/,
    pages: ['/screens/cards.html'],
    reason: 'a combobox shows its value on one line with an ellipsis, like a native select, so at 200% text it cuts a value as long as the control'
  },
  {
    rule: 'resize-text',
    target: /^#appInset div\.btn-group\.btn-group-sm/,
    pages: ['/screens/dashboard.html'],
    reason: 'the visitors card\'s time range buttons show from the `xl` breakpoint, in px, so at 200% text the group is wider than its card'
  },
  {
    rule: 'text-spacing',
    target: /span\.tasks-title\.text-truncate/,
    pages: ['/screens/tasks.html'],
    reason: 'the tasks screen truncates long titles on purpose, like the shadcn/ui original (`.text-truncate` under a 31.25rem max width), and letter spacing makes two more titles reach the limit'
  },

  // pages/stress-text.html: long and unusual text (#69). The cases are what
  // the text does at 320px, with text spacing and at 200%.
  {
    rule: 'reflow',
    target: /^#\w+(-card-title)? (button\.btn-solid|a\.btn-solid|span\.badge|span\.chip|li\.nav-item)/,
    pages: ['/pages/stress-text.html'],
    issue: 543
  },
  {
    rule: 'resize-text',
    target: /^#\w+(-card-title)? (button\.btn-solid|a\.btn-solid|span\.badge|span\.chip|li\.nav-item)/,
    pages: ['/pages/stress-text.html'],
    issue: 543
  },
  {
    rule: 'text-spacing',
    target: /^#\w+ (button\.btn-solid|span\.badge|a\.nav-link)/,
    pages: ['/pages/stress-text.html'],
    issue: 543
  },
  {
    rule: 'hidden-stop',
    target: /(button\.btn-solid\.theme-primary|a\.nav-link(\.active)?)$/,
    pages: ['/pages/stress-text.html'],
    issue: 543
  },
  {
    rule: 'reflow',
    target: /^#\w+ li\.(page|breadcrumb)-item/,
    pages: ['/pages/stress-text.html'],
    issue: 544
  },
  {
    rule: 'resize-text',
    target: /^#\w+ li\.page-item/,
    pages: ['/pages/stress-text.html'],
    issue: 544
  },
  {
    rule: 'hidden-stop',
    target: /a\.page-link$/,
    dirs: ['rtl'],
    pages: ['/pages/stress-text.html'],
    issue: 544
  },
  {
    rule: 'reflow',
    target: /^#word (li\.list-group-item|p)$/,
    pages: ['/pages/stress-text.html'],
    issue: 545
  },
  {
    rule: 'reflow',
    target: /^#word(-input)? (label\.form-label|input\.form-control)$/,
    pages: ['/pages/stress-text.html'],
    issue: 546
  },
  {
    rule: 'aria-tooltip-name',
    target: /\.tooltip\.tooltip-instant\.pg-stress-tooltip$/,
    pages: ['/pages/stress-text.html'],
    reason: 'the empty content case: the tooltip is shown with no text on purpose, so it has no name'
  },
  {
    rule: 'empty-heading',
    state: 'best-practice',
    target: /^#empty-card-title$/,
    pages: ['/pages/stress-text.html'],
    reason: 'the empty content case: the card title is empty on purpose'
  },
  {
    rule: 'target-size',
    target: /^a\[aria-label="(Second m|M)enu item"\]$/,
    pages: ['/pages/stress-text.html'],
    reason: 'the empty content case: a menu item with no text has nothing to give it a height, only an aria-label'
  },
  {
    rule: 'target-size',
    state: 'open',
    target: /^button\[aria-label="Option"\]$/,
    pages: ['/pages/stress-text.html'],
    reason: 'the empty content case: a combobox option with no text has no size, only an aria-label'
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #06080a',
    themes: ['dark'],
    configs: ['gray-cool'],
    pages: ['/pages/stress-text.html'],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#657383 on #0b0f12',
    themes: ['dark'],
    configs: ['gray-cool'],
    pages: ['/pages/stress-text.html'],
    reason: 'gray-cool config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #0a0705',
    themes: ['dark'],
    configs: ['gray-warm'],
    pages: ['/pages/stress-text.html'],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #110d0a',
    themes: ['dark'],
    configs: ['gray-warm'],
    pages: ['/pages/stress-text.html'],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose'
  },
  {
    rule: 'color-contrast',
    colors: '#7f6e60 on #110d0a',
    themes: ['light'],
    configs: ['gray-warm'],
    pages: ['/kitchen-sink/components-toasts.html'],
    reason: 'gray-warm config: its `$gray` moves the muted text (`fg-3`) and subtle secondary steps, which drop under 4.5:1 in dark on purpose, here on the dark toasts of the light page'
  },
  {
    rule: 'color-contrast',
    colors: '#737373 on #f5f5f5',
    themes: ['light'],
    configs: ['shadcn'],
    pages: [
      '/kitchen-sink/components-toasts.html',
      '/pages/stress-text.html',
      '/pages/theme-matrix.html'
    ],
    reason: 'shadcn config: shadcn/ui\'s own muted text color, under 4.5:1 on the toast header\'s background in light'
  },
  {
    rule: 'target-size',
    configs: ['compact'],
    pages: ['/pages/stress-text.html'],
    reason: 'compact config: its denser controls, pagination and link lists go under WCAG 2.2\'s 24px target size on purpose'
  },
  {
    rule: 'target-size',
    configs: ['root-62-5'],
    pages: ['/pages/stress-text.html'],
    reason: 'root-62-5 config: its 62.5% root shrinks what is sized in `rem` under the 24px target size (see its README)'
  },

  // pages/navbars.html and navbars-drawer.html (#67)
  {
    rule: 'color-contrast',
    colors: '#008c45 on #ffffff',
    state: 'open',
    pages: ['/pages/navbars-drawer.html'],
    issue: 183
  },
  {
    rule: 'color-contrast',
    colors: '#008c45 on #ffffff',
    themes: ['light'],
    state: 'open',
    pages: ['/kitchen-sink/components-navbar.html'],
    issue: 183
  },
  {
    rule: 'resize-text',
    target: /li\.nav-item$/,
    pages: ['/pages/navbars.html'],
    reason: 'Bootstrap\'s navbars example: its navbars expand from a breakpoint in px (`sm` to `2xl`), so at 200% text their links are wider than the viewport, like the product example'
  },
  // pages/album.html and blog.html (#66)
  {
    rule: 'color-contrast',
    colors: '#727272 on #080a0c',
    themes: ['dark'],
    pages: ['/pages/blog.html'],
    reason: 'pages/blog.css hard-codes the post meta color of Bootstrap 5\'s blog example, which reads on a white page only'
  },
  {
    rule: 'heading-order',
    state: 'best-practice',
    pages: ['/pages/blog.html'],
    reason: 'Bootstrap\'s blog example: the featured posts, the sidebar sections and the recent posts use h3, h4 and h6 for their look, whatever the level before them'
  },
  {
    rule: 'resize-text',
    target: /div\.row\.g-0\.border/,
    pages: ['/pages/blog.html'],
    reason: 'Bootstrap\'s blog example: the featured post cards have a fixed height (.h-md-250, 250px), so at 200% text their text is cut'
  },
  // pages/carousel.html (#66)
  {
    rule: 'hidden-stop',
    target: /(button\.btn-icon\.btn-sm|carousel-indicators > button:nth-child\(\d\)|button\.active)/,
    pages: ['/pages/carousel.html'],
    reason: 'Bootstrap\'s carousel example: its fixed navbar has no scroll-padding, so walking back with Shift+Tab scrolls the carousel controls and indicators under it'
  },
  // pages/cheatsheet.html (#64)
  {
    rule: 'heading-order',
    state: 'best-practice',
    pages: ['/pages/cheatsheet.html'],
    reason: 'Bootstrap\'s cheatsheet example: the card examples title their cards with h5 right under the section\'s h3'
  },
  {
    rule: 'landmark-unique',
    state: 'best-practice',
    pages: ['/pages/cheatsheet.html'],
    reason: 'Bootstrap\'s cheatsheet example: its table of contents is a `<nav>` with no name, like the unnamed `<nav>` elements of the navbar and pagination examples'
  },
  {
    rule: 'hidden-stop',
    pages: ['/pages/cheatsheet.html'],
    reason: 'Bootstrap\'s cheatsheet example: from 1200px its header is fixed and its section headings sticky, with no scroll-padding, so walking back with Shift+Tab scrolls links and controls under them'
  },
  // Bootstrap 5's own colors and sizes in configs/v5
  ...v5
]
