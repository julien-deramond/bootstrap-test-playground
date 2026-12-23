// Findings of scripts/audit-partials.mjs that are known: tracked as an upstream
// bug (`issue`, a tracking issue in this repository) or intended (`reason`).
// Each entry matches one kind, a partial and, for `needs`, the partial it
// needs.
//
// When an upstream fix lands, remove its entries: the audit fails on an entry
// that no longer matches anything (see "Upstream issue tracking" in CLAUDE.md).
export default [
  // Forms reuse the `.tooltip` markup for validation tooltips and the range's
  // value bubble, and the docs' Option B leaves `tooltip` out.

  {
    kind: 'needs', partial: 'forms', needs: 'tooltip', issue: 216
  },
  {
    kind: 'needs', partial: 'forms/validation', needs: 'tooltip', issue: 216
  },
  {
    kind: 'needs', partial: 'forms/form-range', needs: 'tooltip', issue: 216
  },

  // Composition

  {
    kind: 'needs', partial: 'card', needs: 'nav', reason: '`.card-header-tabs` is a nav, so it only appears with the nav partial'
  },
  {
    kind: 'needs', partial: 'card', needs: 'helpers/theme-colors', reason: 'the links of a card header or footer only follow a `.theme-*` class, which helpers generates: without one, they keep their own color'
  },
  {
    kind: 'needs', partial: 'badge', needs: 'helpers/theme-colors', reason: 'theme colors come from a `.theme-*` class, which helpers generates'
  },
  {
    kind: 'needs', partial: 'buttons', needs: 'helpers/theme-colors', reason: 'theme colors come from a `.theme-*` class, which helpers generates'
  },
  {
    kind: 'needs', partial: 'buttons/button', needs: 'helpers/theme-colors', reason: 'theme colors come from a `.theme-*` class, which helpers generates'
  },
  {
    kind: 'needs', partial: 'utilities/api', needs: 'helpers/theme-colors', reason: 'theme colors come from a `.theme-*` class, which helpers generates'
  },

  // Inside a folder: its index loads every file

  {
    kind: 'needs', partial: 'buttons/button-group', needs: 'buttons/button', reason: 'a button group styles buttons, and `buttons` loads both'
  },
  {
    kind: 'needs', partial: 'forms/combobox', needs: 'forms/form-control', reason: 'the combobox toggle is a `.form-control`, and `forms` loads both'
  },
  {
    kind: 'needs', partial: 'forms/floating-labels', needs: 'forms/form-control', reason: 'a floating label sits on a `.form-control`, and `forms` loads both'
  },
  {
    kind: 'needs', partial: 'forms/combobox', needs: 'forms/combobox-control', reason: 'the chips of an editable combobox sit in a `.combobox-control`, and `forms` loads both'
  },
  {
    kind: 'needs', partial: 'forms/form-adorn', needs: 'forms/form-control', reason: 'an adorned field is a `.form-control`, and `forms` loads both'
  },
  {
    kind: 'needs', partial: 'forms/form-adorn', needs: 'forms/combobox-control', reason: 'combobox-control defines the same control tokens as form-control, and `forms` loads both'
  },

  // Another partial defines the same tokens

  {
    kind: 'needs', partial: 'buttons/button-group', needs: 'forms/form-adorn', reason: 'form-adorn sets the button tokens on its own `.btn-icon`; a button group gets them from buttons/button'
  },
  {
    kind: 'needs', partial: 'card', needs: 'navbar', reason: 'navbar sets `--nav-link-color` for the links it holds; the tabs of a card header get it from nav'
  }
]
