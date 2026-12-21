// Accessibility findings of configs/v5 that are Bootstrap 5's own colors and sizes,
// not Bootstrap v6 bugs: the config reproduces v5's default look, and v5's palette
// has contrast pairs below WCAG AA (`#6c757d` on its dark surface is 3.3:1, `#dc3545` on
// its subtle red 3.4:1), a `#909294` tertiary text, a 16px checkbox and small
// pagination links. Imported by known-issues.js; every entry applies to `v5` only.
const reason = {
  'color-contrast': 'Bootstrap 5\u2019s own colors, which configs/v5 reproduces: v5 draws this text and surface pair below 4.5:1',
  'pairing-contrast': 'Bootstrap 5\u2019s own colors, which configs/v5 reproduces: v5 draws this pairing below 4.5:1 (the light and dark themes are meant for the opposite surface)',
  'target-size': 'Bootstrap 5\u2019s own sizes, which configs/v5 reproduces: its checkbox is 16px and its small pagination links are shorter than 24px'
}

const names = list => new RegExp(`^(${list.join('|')})$`)

export default [
  {
    rule: 'color-contrast',
    colors: '#0053fb on #cfe2ff',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/forced-colors.html',
      '/pages/states.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#0d6efd on #f8f9fa',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-navbar.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#0d6efd on #f8f9fa',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-navbar.html',
      '/pages/stress-narrow.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#198754 on #d1e7dd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#212529 on #0d6efd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-navbar.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#212529 on #198754',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-background.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#212529 on #309365',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-background.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#495057 on #adb5bd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6c757d on #dee2e6',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/focus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6c757d on #e2e3e5',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/customize-theme.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6c757d on #e2e3e5',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-accordion.html',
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
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6c757d on #e9ecef',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/focus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6c757d on #f8f9fa',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-navbar.html',
      '/pages/focus.html',
      '/pages/jumbotrons.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6ea8fe on #084298',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/customize-theme.html',
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6ea8fe on #495057',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/focus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#6edff6 on #087990',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#75b798 on #0f5132',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#808488 on #212529',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/forms-combobox.html',
      '/kitchen-sink/forms-field.html',
      '/pages/js-api.html',
      '/screens/dashboard.html',
      '/screens/playground.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#909294 on #ffffff',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/forms-combobox.html',
      '/kitchen-sink/forms-field.html',
      '/pages/js-api.html',
      '/screens/dashboard.html',
      '/screens/playground.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#9351ee on #140730',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/states.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#a370f7 on #2b3035',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#a370f7 on #3d0a91',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#a7acb1 on #41464b',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#a7acb1 on #495057',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/focus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#b9bec2 on #495057',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/customize-theme.html',
      '/pages/focus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#d20028 on #f8d7da',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/states.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#d63384 on #eadffe',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/grid.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#d63384 on #f8f9fa',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/jumbotrons.html',
      '/pages/navbars.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#d63384 on #fff3cd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/js-api.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dc3545 on #f8d7da',
    themes: ['light'],
    configs: ['v5'],
    pages: [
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
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dc3545 on #f8f9fa',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #6e5f63',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/states.html',
      '/screens/dashboard.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dedede on #6e5f63',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/states.html',
      '/screens/dashboard.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dee2e6 on #0d6efd',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/components-navbar.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#dee2e6 on #6c757d',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-background.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#ea868f on #842029',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#eaa300 on #fff3cd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/states.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#f8f9fa on #fcfcfd',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#f8f9fa on #ffffff',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/pages/menus.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#f8f9fa on #ffffff',
    themes: ['light'],
    configs: ['v5'],
    pages: [
      '/pages/menus.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'color-contrast',
    colors: '#ffda6a on #997404',
    themes: ['dark'],
    configs: ['v5'],
    pages: [
      '/kitchen-sink/utilities-theme.html',
      '/pages/theme-matrix.html'
    ],
    reason: reason['color-contrast']
  },
  {
    rule: 'target-size',
    target: /^input\[(value|aria-label)=/,
    configs: ['v5'],
    pages: ['/screens/cards.html'],
    reason: reason['target-size']
  },
  {
    rule: 'target-size',
    target: /^\.pagination-sm > /,
    configs: ['v5'],
    // The small links are under 24px on macOS fonts only; the Linux runners draw them taller.
    platforms: ['darwin'],
    pages: ['/pages/cheatsheet.html'],
    reason: reason['target-size']
  },
  {
    rule: 'pairing-contrast',
    target: names([
      'accent fg on bg-muted',
      'accent fg-emphasis on bg-muted',
      'danger fg-emphasis on bg-muted',
      'fg-1 on bg-3',
      'fg-body on bg-4',
      'form-control::placeholder',
      'info fg on bg-muted',
      'info fg-emphasis on bg-muted',
      'primary fg on bg-muted',
      'primary fg-emphasis on bg-muted',
      'secondary fg-emphasis on bg-muted',
      'success fg on bg-muted',
      'success fg-emphasis on bg-muted',
      'warning fg on bg-muted',
      'warning fg-emphasis on bg-muted'
    ].map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))),
    themes: ['dark'],
    configs: ['v5'],
    pages: ['/pages/contrast.html'],
    reason: reason['pairing-contrast']
  },
  {
    rule: 'pairing-contrast',
    target: names([
      'badge-outline light',
      'badge-subtle danger',
      'badge-subtle light',
      'badge-subtle secondary',
      'btn-link light',
      'btn-outline light',
      'btn-subtle danger',
      'btn-subtle light',
      'btn-subtle secondary',
      'btn-text light',
      'danger fg on bg-subtle',
      'dark fg-emphasis on bg-muted',
      'form-control::placeholder',
      'light fg on bg-body',
      'light fg on bg-muted',
      'light fg on bg-subtle',
      'secondary fg on bg-muted',
      'secondary fg on bg-subtle',
      'table danger',
      'table light',
      'table secondary'
    ].map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))),
    themes: ['light'],
    configs: ['v5'],
    pages: ['/pages/contrast.html'],
    reason: reason['pairing-contrast']
  }
]
