#!/usr/bin/env node
// Shows what a config changes compared with another.
// Usage: npm run diff-config -- <a> [<b>] [--json] [--tokens-only]
//   <a> and <b> are config names (configs/<name>/), `working` for the working
//   copy (src/styles/), or folders holding a main.scss, like issues/pg-27.
//   With one argument, compares `default` with it.
//
// Compiles both the way Vite does, `main.scss` then `tokens.css` on top, and
// compares them declaration by declaration (scripts/lib/css-diff.mjs):
//   - tokens: custom properties added, removed or changed, global ones (on
//     `:root`) first, then per selector, with their at-rules;
//   - rules: the other declarations, grouped by at-rules and selector.
// Names are compared without their prefix, so configs/prefix-x/ and
// configs/prefix-none/ only show what they change besides it.
// `--json` prints `{ a, b, tokens: { added, removed, changed }, rules: { … } }`.
// Honors BOOTSTRAP_PATH from .env.local, like the dev server. Always exits 0
// once both compile: it's a report, not a check.

import path from 'node:path'
import { loadEnv } from 'vite'
import { bootstrapSource } from './lib/bootstrap.mjs'
import { diffConfigs } from './lib/config-diff.mjs'
import { root } from './lib/configs.mjs'
import { GLOBAL_SCOPE } from './lib/css-diff.mjs'

const args = process.argv.slice(2)
const names = args.filter(arg => !arg.startsWith('--'))
const json = args.includes('--json')
const tokensOnly = args.includes('--tokens-only')
if (names.length === 0 || names.length > 2) {
  console.error('Usage: npm run diff-config -- <a> [<b>] [--json] [--tokens-only]')
  process.exit(1)
}

const [a, b] = names.length === 1 ? ['default', names[0]] : names
const bootstrap = bootstrapSource(loadEnv('production', root, ''))
const bootstrapDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')

let diff
try {
  diff = await diffConfigs(a, b, { bootstrapDir })
} catch (error) {
  console.error(error.sassMessage ?? error.message)
  process.exit(1)
}

if (tokensOnly) {
  delete diff.rules
}

if (json) {
  console.log(JSON.stringify(diff, null, 2))
  process.exit(0)
}

const where = ({ context, selector }) => [context, selector].filter(Boolean).join(' > ')
const total = ({ added, removed, changed }) => added.length + removed.length + changed.length
const summary = ({ added, removed, changed }) => `${added.length} added, ${removed.length} removed, ${changed.length} changed`

// Entries grouped by where they are, in order.
function byPlace(entries) {
  const groups = new Map()
  for (const entry of entries) {
    const key = where(entry)
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }

  return groups
}

console.log(`${a} → ${b}, Bootstrap from ${bootstrap.label}`)

const { tokens } = diff
console.log(`\nTokens: ${summary(tokens)}`)
const tokenLines = [
  ...tokens.changed.map(entry => ({ ...entry, line: `${entry.name}: ${entry.from} → ${entry.to}` })),
  ...tokens.added.map(entry => ({ ...entry, line: `+ ${entry.name}: ${entry.value}` })),
  ...tokens.removed.map(entry => ({ ...entry, line: `- ${entry.name}: ${entry.value}` }))
]
const isGlobal = entry => entry.selector === GLOBAL_SCOPE && !entry.context
for (const [label, entries] of [['Global (:root)', tokenLines.filter(isGlobal)], ['Per selector', tokenLines.filter(entry => !isGlobal(entry))]]) {
  if (entries.length === 0) {
    continue
  }

  console.log(`\n  ${label}: ${entries.length}`)
  for (const [place, group] of byPlace(entries)) {
    if (label !== 'Global (:root)') {
      console.log(`    ${place}`)
    }

    for (const { line } of group) {
      console.log(`${label === 'Global (:root)' ? '    ' : '      '}${line}`)
    }
  }
}

if (diff.rules) {
  const { rules } = diff
  console.log(`\nRules: ${summary(rules)}`)
  const declarationLines = (declarations, sign) => Object.entries(declarations).map(([prop, value]) => `${sign} ${prop}: ${value}`)
  for (const rule of rules.changed) {
    console.log(`\n  ${where(rule)}`)
    for (const [prop, { from, to }] of Object.entries(rule.changed)) {
      console.log(`      ${prop}: ${from} → ${to}`)
    }

    for (const line of [...declarationLines(rule.added, '+'), ...declarationLines(rule.removed, '-')]) {
      console.log(`      ${line}`)
    }
  }

  for (const [sign, list] of [['+', rules.added], ['-', rules.removed]]) {
    for (const rule of list) {
      console.log(`\n${sign} ${where(rule)}`)
      for (const [prop, value] of Object.entries(rule.declarations)) {
        console.log(`    ${prop}: ${value}`)
      }
    }
  }
}

if (total(tokens) === 0 && (!diff.rules || total(diff.rules) === 0)) {
  console.log('\nNo difference.')
}
