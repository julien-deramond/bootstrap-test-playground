// The page's style rules, as the cascade sees them: each rule with its
// selector, cascade layer, conditions (@media, @supports, @container), source
// order and declarations, and the `var()` references in a declared value. The
// token inspector (src/js/token-inspector.js) builds on it, and so should any
// other tool that needs the live cascade, rather than parse the stylesheets
// again. The token reference (pages/tokens.js) parses the sheets' text with
// PostCSS instead (scripts/lib/token-audit.mjs): it needs every read of every
// token, and the CSSOM loses one when a longhand overrides a shorthand written
// with `var()` (`border-color: var(--x)` then `border-bottom-color`), the
// other longhands keeping an empty value. Here, such a read is missing from
// the element's properties; the winner and its value stay right.
//
// It reads `document.styleSheets` on each call, so it follows a config or
// `?css=dist` swap (src/js/configs.js) and Vite's injected `<style>` tags. A
// cross-origin sheet throws on `cssRules`: it is skipped and listed in
// `skipped`.
//
// Declarations come from `style.cssText`, not from iterating `style`: a
// shorthand that holds a `var()`, like `padding: var(--bs-btn-padding-y)
// var(--bs-btn-padding-x)`, has no value on its longhands in the CSSOM.
//
// The cascade order follows CSS Cascade 5 for author styles: `!important`
// first, then inline styles, then unlayered rules, then layers from the last
// declared to the first (reversed for `!important`), then specificity, then
// source order. Nested layers are ordered by first appearance of their full
// name, which is exact for Bootstrap's flat layers and close enough otherwise.
// Callers should compare the winner's value with getComputedStyle() and say so
// when they differ, rather than trust this order blindly.

const STATE_PSEUDO_CLASSES = new Set(['hover', 'focus', 'focus-visible', 'focus-within', 'active'])
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter'])

// Index of the parenthesis that closes the one at `start`, quotes included.
function closing(text, start) {
  let depth = 0
  let quote = ''
  for (let index = start; index < text.length; index++) {
    const char = text[index]
    if (quote) {
      if (char === '\\') {
        index++
      } else if (char === quote) {
        quote = ''
      }
    } else {
      switch (char) {
        case '"':
        case '\'': {
          quote = char

          break
        }

        case '(':
        case '[': {
          depth++

          break
        }

        case ')':
        case ']': {
          depth--
          if (depth === 0) {
            return index
          }

          break
        }
 // No default
      }
    }
  }

  return text.length - 1
}

// Splits `text` on `separator` outside parentheses, brackets and quotes.
export function splitTopLevel(text, separator = ',') {
  const parts = []
  let depth = 0
  let quote = ''
  let start = 0
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quote) {
      if (char === '\\') {
        index++
      } else if (char === quote) {
        quote = ''
      }
    } else if (char === '"' || char === '\'') {
      quote = char
    } else if (char === '(' || char === '[') {
      depth++
    } else if (char === ')' || char === ']') {
      depth--
    } else if (char === separator && depth === 0) {
      parts.push(text.slice(start, index))
      start = index + 1
    }
  }

  parts.push(text.slice(start))
  return parts.map(part => part.trim()).filter(Boolean)
}

const IDENT = /^-?(?:[\w-]|\\.)+/

// [a, b, c] specificity of one complex selector.
export function specificity(selector) {
  let a = 0
  let b = 0
  let c = 0
  const add = ([x, y, z]) => {
    a += x
    b += y
    c += z
  }

  const max = list => splitTopLevel(list).map(specificity).reduce((best, next) => (compare(next, best) > 0 ? next : best), [0, 0, 0])

  for (let index = 0; index < selector.length;) {
    const char = selector[index]
    const rest = selector.slice(index + 1)
    if (char === '#') {
      a++
      index += 1 + (rest.match(IDENT)?.[0].length ?? 0)
    } else if (char === '.') {
      b++
      index += 1 + (rest.match(IDENT)?.[0].length ?? 0)
    } else if (char === '[') {
      b++
      index = closing(selector, index) + 1
    } else if (char === ':') {
      const element = rest.startsWith(':')
      const name = (element ? rest.slice(1) : rest).match(IDENT)?.[0] ?? ''
      let end = index + (element ? 2 : 1) + name.length
      let args = ''
      if (selector[end] === '(') {
        const close = closing(selector, end)
        args = selector.slice(end + 1, close)
        end = close + 1
      }

      const lower = name.toLowerCase()
      if (element || LEGACY_PSEUDO_ELEMENTS.has(lower)) {
        c++
      } else if (lower === 'where') {
        // Adds nothing.
      } else if (['is', 'not', 'has', 'matches', '-webkit-any', '-moz-any'].includes(lower)) {
        add(max(args))
      } else if (['nth-child', 'nth-last-child'].includes(lower) && /\sof\s/i.test(args)) {
        b++
        add(max(args.replace(/^.*?\sof\s/i, '')))
      } else {
        b++
      }

      index = end
    } else if (/[\w-]|\\/.test(char)) {
      const name = selector.slice(index).match(IDENT)?.[0] ?? char
      // A namespace prefix (`svg|rect`) counts once, with its type.
      if (selector[index + name.length] !== '|') {
        c++
      }

      index += name.length
    } else {
      // `*`, combinators, whitespace, `|`.
      index++
    }
  }

  return [a, b, c]
}

export function compare(x, y) {
  for (let index = 0; index < 3; index++) {
    if (x[index] !== y[index]) {
      return x[index] - y[index]
    }
  }

  return 0
}

// A complex selector without its state pseudo-classes (:hover, :focus,
// :focus-visible, :focus-within, :active) and pseudo-elements (::before,
// ::placeholder…), outside parentheses, so `.btn:hover` can be matched against
// a button that isn't hovered: { selector, states: ['hover'] }.
export function stripStates(selector) {
  let output = ''
  let compound = false
  let removed = false
  const states = []
  const flush = () => {
    if (removed && !compound) {
      output += '*'
    }

    compound = false
    removed = false
  }

  for (let index = 0; index < selector.length;) {
    const char = selector[index]
    if (char === ':') {
      const element = selector[index + 1] === ':'
      const name = selector.slice(index + (element ? 2 : 1)).match(IDENT)?.[0] ?? ''
      let end = index + (element ? 2 : 1) + name.length
      if (selector[end] === '(') {
        end = closing(selector, end) + 1
      }

      const lower = name.toLowerCase()
      if (element || LEGACY_PSEUDO_ELEMENTS.has(lower)) {
        states.push(`::${lower}`)
        removed = true
      } else if (STATE_PSEUDO_CLASSES.has(lower)) {
        states.push(lower)
        removed = true
      } else {
        output += selector.slice(index, end)
        compound = true
      }

      index = end
    } else if (char === '[' || char === '(') {
      const end = closing(selector, index) + 1
      output += selector.slice(index, end)
      compound = true
      index = end
    } else if (/[\s>+~]/.test(char)) {
      flush()
      output += char
      index++
    } else {
      output += char
      compound = true
      index++
    }
  }

  flush()
  return { selector: output.trim(), states: [...new Set(states)] }
}

// Whether `element` matches `selector`, false when the browser can't parse it
// (another engine's prefixed pseudo-class, for example).
export function matches(element, selector) {
  try {
    return element.matches(selector)
  } catch {
    return false
  }
}

// The declarations of a CSSStyleDeclaration: [{ name, value, important }].
export function declarations(style) {
  return splitTopLevel(style.cssText, ';').flatMap(text => {
    const colon = text.indexOf(':')
    if (colon === -1) {
      return []
    }

    const name = text.slice(0, colon).trim()
    let value = text.slice(colon + 1).trim()
    const important = /!\s*important\s*$/i.test(value)
    if (important) {
      value = value.replace(/!\s*important\s*$/i, '').trim()
    }

    return { name: name.startsWith('--') ? name : name.toLowerCase(), value, important }
  })
}

// The `var()` references of a value, outside other var()s' fallbacks:
// [{ name, fallback }], `fallback` being the fallback's text or null.
export function varReferences(value) {
  const references = []
  const pattern = /var\(\s*/gi
  let match
  while ((match = pattern.exec(value))) {
    const open = match.index + 3
    const close = closing(value, open)
    const inside = value.slice(match.index + match[0].length, close)
    const [name, ...fallback] = splitTopLevel(`${inside} `, ',')
    references.push({ name: name.trim(), fallback: fallback.length > 0 ? inside.slice(inside.indexOf(',') + 1).trim() : null })
    pattern.lastIndex = close + 1
  }

  return references
}

// Replaces each var() of `value` with `resolve(name)`, or with its fallback
// when that returns null. Returns null when a reference has neither.
export function substitute(value, resolve) {
  let output = ''
  let last = 0
  const pattern = /var\(\s*/gi
  let match
  while ((match = pattern.exec(value))) {
    const close = closing(value, match.index + 3)
    const inside = value.slice(match.index + match[0].length, close)
    const comma = splitTopLevel(`${inside} `, ',').length > 1 ? inside.indexOf(',') : -1
    const name = (comma < 0 ? inside : inside.slice(0, comma)).trim()
    let replacement = resolve(name)
    if (replacement === null || replacement === '') {
      replacement = comma < 0 ? null : substitute(inside.slice(comma + 1).trim(), resolve)
    }

    if (replacement === null) {
      return null
    }

    output += value.slice(last, match.index) + replacement
    last = close + 1
    pattern.lastIndex = last
  }

  return output + value.slice(last)
}

const conditionOf = rule => {
  const type = rule.constructor.name
  if (type === 'CSSMediaRule') {
    const text = rule.media.mediaText
    return { type: 'media', text, active: !text || matchMedia(text).matches }
  }

  if (type === 'CSSSupportsRule') {
    return { type: 'supports', text: rule.conditionText, active: CSS.supports(rule.conditionText) }
  }

  if (type === 'CSSContainerRule') {
    // Can't be evaluated from script.
    return { type: 'container', text: rule.conditionText ?? rule.containerQuery ?? '', active: null }
  }

  if (type === 'CSSScopeRule') {
    return { type: 'scope', text: [rule.start, rule.end].filter(Boolean).join(' to '), active: null }
  }

  if (type === 'CSSStartingStyleRule') {
    return { type: 'starting-style', text: '', active: false }
  }

  return null
}

// A nested rule's selector, made absolute: `&` stands for its parent.
const nest = (parent, selector) => {
  if (!parent) {
    return selector
  }

  return splitTopLevel(selector).map(part => (part.includes('&') ? part.replaceAll('&', `:is(${parent})`) : `:is(${parent}) ${part}`)).join(', ')
}

const sheetLabel = sheet => {
  const owner = sheet.ownerNode
  if (sheet.href) {
    return new URL(sheet.href).pathname.split('/').pop()
  }

  return owner?.dataset?.viteDevId?.split('/').pop() ?? `<${owner?.localName ?? 'style'}>`
}

// Every style rule of the document, in source order: { rules, layers,
// skipped }. Each rule is { selector, parts, layer, conditions, sheet, order,
// declarations, rule }: `parts` are the complex selectors of the list, `layer`
// the dotted layer name or null when unlayered, `conditions` the at-rules
// around it with `active` true, false or null (can't tell). `layers` lists the
// layer names in cascade order, first declared first.
export function readRules(doc = document) {
  const rules = []
  const layers = []
  const skipped = []
  let anonymous = 0
  const declare = name => {
    if (!layers.includes(name)) {
      layers.push(name)
    }
  }

  const walk = (list, context) => {
    for (const rule of list) {
      const type = rule.constructor.name
      if (type === 'CSSLayerStatementRule') {
        for (const name of rule.nameList) {
          declare(context.layer ? `${context.layer}.${name}` : name)
        }
      } else if (type === 'CSSLayerBlockRule') {
        const name = rule.name || `(anonymous ${++anonymous})`
        const layer = context.layer ? `${context.layer}.${name}` : name
        declare(layer)
        walk(rule.cssRules, { ...context, layer })
      } else if (type === 'CSSImportRule') {
        let imported
        try {
          imported = rule.styleSheet?.cssRules
        } catch {
          skipped.push(rule.href)
        }

        if (imported) {
          const layer = rule.layerName === null || rule.layerName === undefined ?
            context.layer :
            [context.layer, rule.layerName || `(anonymous ${++anonymous})`].filter(Boolean).join('.')
          if (layer) {
            declare(layer)
          }

          const media = rule.media?.mediaText
          const conditions = media ? [...context.conditions, { type: 'media', text: media, active: matchMedia(media).matches }] : context.conditions
          walk(imported, { ...context, layer, conditions })
        }
      } else if (type === 'CSSStyleRule') {
        const selector = nest(context.parent, rule.selectorText)
        rules.push({
          selector,
          parts: splitTopLevel(selector),
          layer: context.layer ?? null,
          conditions: context.conditions,
          sheet: context.sheet,
          order: rules.length,
          declarations: declarations(rule.style),
          rule
        })
        if (rule.cssRules?.length) {
          walk(rule.cssRules, { ...context, parent: selector })
        }
      } else if (type === 'CSSNestedDeclarations' && context.parent) {
        const selector = context.parent
        rules.push({
          selector,
          parts: splitTopLevel(selector),
          layer: context.layer ?? null,
          conditions: context.conditions,
          sheet: context.sheet,
          order: rules.length,
          declarations: declarations(rule.style),
          rule
        })
      } else if (rule.cssRules) {
        const condition = conditionOf(rule)
        walk(rule.cssRules, { ...context, conditions: condition ? [...context.conditions, condition] : context.conditions })
      }
    }
  }

  for (const sheet of doc.styleSheets) {
    if (sheet.disabled) {
      continue
    }

    let list
    try {
      list = sheet.cssRules
    } catch {
      skipped.push(sheet.href)
      continue
    }

    const media = sheet.media?.mediaText
    walk(list, {
      layer: null,
      parent: null,
      sheet: sheetLabel(sheet),
      conditions: media ? [{ type: 'media', text: media, active: matchMedia(media).matches }] : []
    })
  }

  return { rules, layers, skipped }
}

// Orders two candidates of the cascade for the same property: positive when
// `x` wins over `y`. A candidate is { important, inline, layerRank,
// specificity, order }, `layerRank` being the layer's index in `layers`, or
// Infinity when unlayered.
export function cascadeCompare(x, y) {
  if (x.important !== y.important) {
    return x.important ? 1 : -1
  }

  if (x.inline !== y.inline) {
    return x.inline ? 1 : -1
  }

  if (x.layerRank !== y.layerRank) {
    // Normal declarations: unlayered, then the last layer, wins. Important
    // ones: the first layer wins, and unlayered comes last.
    const priority = ({ important, layerRank }) => {
      if (!important) {
        return layerRank
      }

      return layerRank === Number.POSITIVE_INFINITY ? Number.NEGATIVE_INFINITY : -layerRank
    }

    return priority(x) > priority(y) ? 1 : -1
  }

  return compare(x.specificity, y.specificity) || x.order - y.order
}
