#!/usr/bin/env node
// Writes a combination of configs as a config of its own, configs/<name>/, and
// updates the configs table.
// Usage: npm run compose-config <a> <b> [<c>…] -- --as <name> [--force]
// A later config wins over an earlier one. Sass merges the maps they share,
// and every value a config replaces is printed. A config whose main.scss does
// more than configure `bootstrap/scss/bootstrap` is refused
// (scripts/lib/compose-config.mjs), and nothing is written.

import { composeConfig } from './lib/compose-config.mjs'
import { fail } from './lib/configs.mjs'

const USAGE = 'Usage: npm run compose-config <a> <b> [<c>…] -- --as <name> [--force]   (names: lowercase letters, digits, dashes)'

const args = process.argv.slice(2)
const force = args.includes('--force')
const asIndex = args.indexOf('--as')
const name = asIndex === -1 ? undefined : args[asIndex + 1]
const from = args.filter((arg, index) => arg !== '--force' && (asIndex === -1 || (index !== asIndex && index !== asIndex + 1)))

if (!name || from.length === 0 || from.some(arg => arg.startsWith('-'))) {
  fail(USAGE)
}

let composed
try {
  composed = composeConfig({ name, from, force })
} catch (error) {
  fail(error.message)
}

const { overrides, merged } = composed
console.log(`Composed configs/${name}/ from ${from.join(', ')}`)
if (merged.length > 0) {
  console.log(`\nMaps merged with map.deep-merge(): ${merged.join(', ')}`)
}

console.log(overrides.length > 0 ? `\nOverrides, the last value wins:\n${overrides.map(line => `  ${line}`).join('\n')}` : '\nNo overrides: no two configs give an option different values')
console.log(`\nCheck that it compiles with npm run check-configs, and preview it with ?config=${name}`)
