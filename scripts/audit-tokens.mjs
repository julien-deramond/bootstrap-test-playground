#!/usr/bin/env node
// Audits the `--bs-*` custom properties of every config's compiled CSS: the
// working copy, configs/<name>/ and issues/<name>/, each with its tokens.css.
// Usage: npm run audit-tokens [-- [--all] [<folder>…]]
//        npm run audit-tokens -- --render
//
// Four kinds of findings, each with the Sass file and line that causes it:
//   - undefined: read without a fallback and never defined, so the whole
//     declaration is dropped. Usually a bug, like a renamed token.
//   - hook: read with a fallback and never defined. An intended hook, listed so
//     a new one stands out.
//   - unused: defined and never read.
//   - foreign: defined only on component selectors, and read on a selector
//     that shares no class family with any of them (`.chip` vs `.nav-link`).
//     Often intended composition, like `.combobox-toggle.form-control`.
// Known findings are listed in scripts/known-tokens.mjs. The report only shows
// the others, or all of them with --all. Exits non-zero when there is a new
// finding or when a known one no longer happens anywhere.
// Folders as arguments (`-- issues/pg-173`) audit only those, without the
// check for known entries that no longer happen, which needs every folder.
// Tokens are named like in the Sass source, without the `bs-` prefix.
//
// --render checks what the static audit can't: that overriding each component
// token of configs/default changes the rendering. See scripts/lib/render-tokens.mjs.

import fs from 'node:fs'
import path from 'node:path'
import { loadEnv } from 'vite'
import { bootstrapSource } from './lib/bootstrap.mjs'
import { readComposedFrom, root, styleFolders } from './lib/configs.mjs'
import { renderTokens } from './lib/render-tokens.mjs'
import { GLOBAL_SELECTOR, KINDS, matchesKnown } from './lib/token-audit.mjs'
import { tokenSources } from './lib/token-sources.mjs'
import known from './known-tokens.mjs'

// Bugs are tracked, intended findings explained: see "Upstream issue tracking" in CLAUDE.md.
for (const entry of known) {
  if (Boolean(entry.issue) === Boolean(entry.reason)) {
    throw new Error(`scripts/known-tokens.mjs: each entry needs either an \`issue\` or a \`reason\`: ${entry.tokens?.join(', ') ?? entry.pattern}`)
  }
}

const showAll = process.argv.includes('--all')
const targets = process.argv.slice(2).filter(argument => !argument.startsWith('--')).map(argument => path.resolve(argument))
const folders = targets.length ? targets : styleFolders()
for (const folder of targets) {
  if (!fs.existsSync(path.join(folder, 'main.scss'))) {
    throw new Error(`${path.relative(root, folder)} has no main.scss: pass a config's folder, like configs/no-shadows or issues/pg-173`)
  }
}

const bootstrap = bootstrapSource(loadEnv('production', root, ''))
const bootstrapDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')

// The records and the analysis are shared with pages/tokens.html: see
// scripts/lib/token-audit.mjs and scripts/lib/token-sources.mjs.
const { audit } = tokenSources({ bootstrapDir, folders })

// The config a reproduction's style files were copied from, which new-issue
// and import-issue record in its page: `<meta name="playground-config"
// content="no-shadows">`. Empty for configs/<name>/, the working copy and a
// reproduction without the tag.
function sourceConfig(folder) {
  const page = path.join(folder, 'index.html')
  const tag = fs.existsSync(page) ? fs.readFileSync(page, 'utf8').match(/<meta name="playground-config"[^>]*>/)?.[0] : undefined
  return tag?.match(/\scontent="([^"]*)"/)?.[1].trim() ?? ''
}

// `configs` limits an entry to some folders, by name: `no-transitions`. A
// reproduction answers to its own name and to the config it was copied from
// (`new-issue pg-173 -- --config no-shadows`), so the entries of that config
// apply to it without naming it. So does a composed config to the configs on
// its README's `Composed from:` line.
const namesOf = folder => [path.basename(folder), sourceConfig(folder), ...readComposedFrom(folder)].filter(Boolean)

function printFinding({ token, places, definedOn }, reason) {
  console.log(`    ${token}${reason ? `  (${reason})` : ''}`)
  if (definedOn) {
    console.log(`      defined on ${definedOn.slice(0, 3).join(' | ')}${definedOn.length > 3 ? ' | …' : ''}`)
  }

  const shown = [...new Map(places.map(place => [`${place.selector} ${place.where}`, place])).values()]
  for (const { selector, where: at } of shown.slice(0, 3)) {
    console.log(`      ${selector}${at ? `  ${at}` : ''}`)
  }

  if (shown.length > 3) {
    console.log(`      … ${shown.length - 3} more`)
  }
}

console.log(`Bootstrap: ${bootstrap.label}\n`)

if (process.argv.includes('--render')) {
  const { findings, defined, reads } = await audit(path.join(root, 'configs/default'))
  process.exitCode = await renderTokens({
    defined, reads, unused: new Set(findings.filter(({ kind }) => kind === 'unused').map(({ token }) => token)), isGlobal: selector => GLOBAL_SELECTOR.test(selector)
  })
  process.exit()
}

const used = new Set()
let problems = 0

for (const folder of folders) {
  const name = path.relative(root, folder)
  const { findings } = await audit(folder)
  const names = namesOf(folder)
  const entryOf = finding => known.find(entry => matchesKnown(entry, finding, names))
  for (const finding of findings) {
    const entry = entryOf(finding)
    if (entry) {
      used.add(entry)
    }
  }

  const fresh = findings.filter(finding => !entryOf(finding))
  problems += fresh.length
  const listed = showAll ? findings : fresh
  console.log(`${fresh.length ? '✗' : '✓'} ${name}: ${fresh.length} new, ${findings.length - fresh.length} known`)

  for (const [kind, label] of Object.entries(KINDS)) {
    const group = listed.filter(finding => finding.kind === kind)
    if (group.length) {
      console.log(`  ${label} (${kind}): ${group.length}`)
      for (const finding of group) {
        const entry = entryOf(finding)
        printFinding(finding, entry && (entry.issue ? `#${entry.issue}` : entry.reason))
      }
    }
  }
}

const stale = targets.length ? [] : known.filter(entry => !used.has(entry))
for (const entry of stale) {
  console.log(`\n✗ Known entry no longer found anywhere, remove it from scripts/known-tokens.mjs: ${entry.kind} ${entry.tokens?.join(', ') ?? entry.pattern}${entry.issue ? ` (#${entry.issue})` : ''}`)
  if (entry.issue) {
    console.log(`  If Bootstrap fixed it, mark #${entry.issue} \`upstream-fixed\` and close it (step 3 of "Upstream issue tracking" in CLAUDE.md).`)
  }
}

if (problems) {
  console.log('\nFor each new finding: if it’s a Bootstrap bug, open a tracking issue in this repository labeled `upstream`')
  console.log('(see "Upstream issue tracking" in CLAUDE.md), then add it to scripts/known-tokens.mjs with `issue: <n>`.')
  console.log('If it’s intended, add it with a `reason`.')
}

process.exitCode = problems || stale.length ? 1 : 0
