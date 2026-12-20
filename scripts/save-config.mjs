#!/usr/bin/env node
// Snapshots the working copy (src/styles/) into configs/<name>/, starts its
// README.md from scripts/templates/config/, and updates the configs table.
// Usage: npm run save-config <name> [-- "Description"] [--category <id>] [--force]
// Without --category, a new config asks for one in a terminal, and lands in
// `other` elsewhere. The token editor saves through the same saveConfig()
// (scripts/lib/configs.mjs), from the dev server.

import fs from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import {
  CATEGORIES, NAME_PATTERN, configDir, fail, saveConfig
} from './lib/configs.mjs'

const USAGE = 'Usage: npm run save-config <name> [-- "Description"] [--category <id>] [--force]   (name: lowercase letters, digits, dashes)'

const args = process.argv.slice(2)
const force = args.includes('--force')
const categoryIndex = args.indexOf('--category')
let category = categoryIndex === -1 ? '' : args[categoryIndex + 1] ?? ''
const [name, ...descriptionWords] = args.filter((arg, index) => arg !== '--force' && (categoryIndex === -1 || (index !== categoryIndex && index !== categoryIndex + 1)))

if (!name || !NAME_PATTERN.test(name)) {
  fail(USAGE)
}

const categoryIds = CATEGORIES.map(({ id }) => id)
if (categoryIndex !== -1 && !categoryIds.includes(category)) {
  fail(`Unknown category \`${category}\`. Pick one of: ${categoryIds.join(', ')}`)
}

const isNew = !fs.existsSync(path.join(configDir(name), 'README.md'))
const refused = name === 'default' || (fs.existsSync(configDir(name)) && !force)

if (isNew && !refused && !category && process.stdin.isTTY) {
  console.log('What does this config customize?')
  for (const [index, { id, description }] of CATEGORIES.entries()) {
    console.log(`  ${index + 1}. ${id.padEnd(12)} ${description}`)
  }

  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await prompt.question(`Category (1-${CATEGORIES.length} or id, Enter for other): `)).trim()
  prompt.close()
  category = CATEGORIES[Number(answer) - 1]?.id ?? (categoryIds.includes(answer) ? answer : 'other')
}

try {
  saveConfig({
    name, description: descriptionWords.join(' ').trim(), category, force
  })
} catch (error) {
  fail(error.message)
}

console.log(`Saved src/styles/ to configs/${name}/`)
console.log(`Describe it in configs/${name}/README.md: the configs table in configs/README.md is generated from it`)
console.log(`Preview it with the toolbar's "Config" list or ?config=${name}`)
