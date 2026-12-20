// Reads the theme colors from the page's compiled CSS, so a config that adds,
// removes or renames them, or changes the custom property prefix, shows up
// without a hardcoded list. Used by pages/contrast.html,
// pages/theme-matrix.html and pages/tokens.html.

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

// Light, dark, then the config's custom `[data-bs-theme="…"]` modes.
export function colorModes() {
  const found = new Set(['light', 'dark'])
  for (const rule of styleRules()) {
    for (const [, mode] of rule.selectorText.matchAll(/\[data-bs-theme="?([\w-]+)"?\]/g)) {
      found.add(mode)
    }
  }

  return [...found]
}

// The custom property prefix of the config (`bs-`, `x-` for configs/prefix-x/,
// empty for configs/prefix-none/), from the `…body-bg` token root defines,
// which every entry point has, even without theme colors (reboot-only).
export function tokenPrefix() {
  for (const rule of styleRules()) {
    if (/:root/.test(rule.selectorText)) {
      const name = [...rule.style].find(property => /^--[\w-]*body-bg$/.test(property))
      if (name) {
        return name.slice(2, -'body-bg'.length)
      }
    }
  }

  return themeColors().prefix
}
