// The index of Bootstrap's component token maps, for the token editor's
// Component tab (src/js/token-editor.js), which exports an edit made on a
// component rule as an entry of the map that writes that rule: `--btn-padding-x`
// on `.btn, .btn-link, …` goes in `$button-tokens`.
//
// The compiled CSS doesn't name the map: token maps are written by one mixin
// (`mixins/_tokens.scss`), so the source map of every such declaration points
// there. So the maps are read from the Sass source (`$button-tokens:
// defaults((--btn-gap: …, …), $button-tokens)`), and a compiled rule belongs
// to the maps whose keys it declares. Rules with no map, like the size and
// variant rules of buttons, keep the `file:line` their first token comes from,
// which names their Sass route.
//
// vite.config.js serves it as `virtual:playground-token-maps`, from the same
// compile of configs/default as `virtual:playground-tokens` (#48).
import fs from 'node:fs'
import path from 'node:path'
import { bootstrapScssFiles } from './bootstrap.mjs'

const MAP_START = /^\s*\$([\w-]+-tokens)\s*:\s*defaults\(\s*$/

// `{ '$button-tokens': { at: 'bootstrap/scss/buttons/_button.scss:26', keys: ['--btn-gap', …], emitted } }`
// for every `$<name>-tokens: defaults(` map with literal keys, `emitted`
// being the keys whose default isn't `null`.
export function readTokenMaps(bootstrapDir, files = bootstrapScssFiles(bootstrapDir)) {
  const maps = {}
  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split('\n')
    for (const [index, line] of lines.entries()) {
      const [, name] = MAP_START.exec(line) ?? []
      if (!name) {
        continue
      }

      // The keys of the literal map, up to the user's map that `defaults()`
      // merges in. A `null` value isn't written out (`--toast-color: null`).
      const keys = []
      const emitted = []
      for (const next of lines.slice(index + 1)) {
        if (new RegExp(`^\\s*\\$${name}\\b`).test(next) || /^\s*\);/.test(next)) {
          break
        }

        const [, key, value] = next.match(/^\s*(--[\w-]+)\s*:\s*(.*?),?\s*$/) ?? []
        if (key) {
          keys.push(key)
          if (value !== 'null') {
            emitted.push(key)
          }
        }
      }

      if (keys.length > 0) {
        maps[`$${name}`] = { at: `bootstrap/${path.relative(bootstrapDir, file).split(path.sep).join('/')}:${index + 1}`, keys, emitted }
      }
    }
  }

  return maps
}

// The rules of `records` (scripts/lib/token-audit.mjs, with `where`) that set
// component tokens, `:root`, color modes and `@property` aside: `[{ selector,
// context, layer, maps, at }]`. `maps` are the maps whose written keys the
// rule all declares, `at` where its first token comes from. Names are unprefixed with
// `unprefix`.
export function tokenMapIndex(records, { maps, unprefix = name => name }) {
  const rules = new Map()
  for (const {
    prop, selector, where, layer, context
  } of records) {
    if (!prop.startsWith('--') || selector.startsWith('@') || /:root|:host|\[data-bs-theme/.test(selector)) {
      continue
    }

    const key = `${layer}|${context}|${selector}`
    if (!rules.has(key)) {
      rules.set(key, {
        selector, context, layer, at: where, props: new Set()
      })
    }

    rules.get(key).props.add(unprefix(prop))
  }

  return [...rules.values()].map(({ props, ...rule }) => ({
    ...rule,
    maps: Object.entries(maps).filter(([, { emitted }]) => emitted.length > 0 && emitted.every(key => props.has(key))).map(([name]) => name)
  }))
}
