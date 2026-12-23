// The global custom properties of a page as the browser resolves them, and what
// differs between two pages. The compare view's "Diff tokens" panel uses it.
//
// Names come from the stylesheets rather than from the computed style: Firefox
// leaves some custom properties out when it's enumerated. Every rule that
// matches <html> counts, whatever its layer or conditions: Bootstrap's `:root,
// :host`, tokens.css and the rules of the color mode in use. Values come from
// getComputedStyle(), which replaces each var(), so only names carry a prefix.
import { matches, readRules } from './tokens/rules.js'

// `--x-radius-1` → `--radius-1`, so configs/prefix-x/ and configs/prefix-none/
// compare with the others. A name without the prefix stays whole, like the
// `--bs-body-font-family` that the Font setting adds whatever the config.
export const stripPrefix = (name, prefix) => (name.startsWith(`--${prefix}`) ? `--${name.slice(prefix.length + 2)}` : name)

// Map of token name, without `prefix`, to computed value, in stylesheet order.
// A token with an empty value counts as not set.
export function readRootTokens(doc, prefix) {
  const html = doc.documentElement
  const names = new Set()
  for (const { selector, declarations } of readRules(doc).rules) {
    if (matches(html, selector)) {
      for (const { name } of declarations) {
        names.add(name)
      }
    }
  }

  for (const name of html.style) {
    names.add(name)
  }

  const style = doc.defaultView.getComputedStyle(html)
  const tokens = new Map()
  for (const name of names) {
    const value = name.startsWith('--') ? style.getPropertyValue(name).trim() : ''
    if (value) {
      tokens.set(stripPrefix(name, prefix), value)
    }
  }

  return tokens
}

// `{ changed: [{ name, from, to }], onlyA: [{ name, value }], onlyB }` between
// two maps of readRootTokens(), each list in stylesheet order.
export function diffTokens(a, b) {
  const only = (tokens, other) => [...tokens].filter(([name]) => !other.has(name)).map(([name, value]) => ({ name, value }))
  return {
    changed: [...a].filter(([name, value]) => b.has(name) && b.get(name) !== value).map(([name, from]) => ({ name, from, to: b.get(name) })),
    onlyA: only(a, b),
    onlyB: only(b, a)
  }
}
