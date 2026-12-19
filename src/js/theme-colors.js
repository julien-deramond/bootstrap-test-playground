// Reads the theme colors from the page's compiled CSS, so a config that adds,
// removes or renames them, or changes the custom property prefix, shows up
// without a hardcoded list. Used by pages/contrast.html and
// pages/theme-matrix.html.

// Every style rule of the page's same-origin stylesheets, inside layers and
// media rules too.
export function styleRules() {
  const found = []
  const walk = list => {
    for (const rule of list) {
      if (rule instanceof CSSStyleRule) {
        found.push(rule)
      }

      if (rule.cssRules) {
        walk(rule.cssRules)
      }
    }
  }

  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules)
    } catch {
      // Cross-origin stylesheets can't be read.
    }
  }

  return found
}

// The theme colors, from the `.theme-<color>` rules that set
// `--<prefix>theme-contrast` to the color's own `…<color>-contrast`, and the
// custom property prefix with them. That leaves out the `.theme-*` classes
// that aren't colors: the `theme-contrast`, `theme-subtle`, `theme-muted` and
// `theme-border` utilities and helpers, and `.theme-reset`.
export function themeColors() {
  const themes = []
  let prefix = 'bs-'
  for (const rule of styleRules()) {
    const [, theme] = rule.selectorText.match(/^\.theme-([\w-]+)$/) ?? []
    const property = theme && [...rule.style].find(name => name.endsWith('theme-contrast'))
    if (property && !themes.includes(theme) && rule.style.getPropertyValue(property).includes(`${theme}-contrast`)) {
      themes.push(theme)
      prefix = property.slice(2, -'theme-contrast'.length)
    }
  }

  return { themes, prefix }
}
