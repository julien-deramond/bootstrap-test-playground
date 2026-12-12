#!/usr/bin/env node
// Regenerates kitchen-sink/*.html from the live examples in Bootstrap's docs
// (site/src/content/docs/{components,forms}/*.mdx), so the kitchen sink always
// uses the current v6 markup. A page whose MDX has `<script>` blocks gets them
// in kitchen-sink/<page>.js, and the docs' demo wiring
// (site/src/assets/partials/snippets.js) is copied to
// src/js/generated/snippets.js, which every page runs. The sync then lists the
// ids, classes and attributes those scripts look for that no page has. The
// generator lives in scripts/lib/kitchen-sink.mjs.
//
// The npm package does not ship the docs, so this needs a Bootstrap checkout:
//   npm run sync-kitchen-sink -- ../twbs/bootstrap
// or set BOOTSTRAP_PATH in .env.local and run `npm run sync-kitchen-sink`.
//
// Every sync writes kitchen-sink/manifest.json, a hash of each example. With
// --report, it also lists the examples added, removed and changed since the
// previous sync (the pages and manifest as they were on disk) in
// reports/kitchen-sink/report.md, which the nightly canary puts in its pull
// request. The first sync, with no manifest yet, only writes the manifest.
// With BOOTSTRAP_PATH, the dev server also resyncs a page when its MDX changes.

import fs from 'node:fs'
import path from 'node:path'
import { loadEnv } from 'vite'
import { root } from './lib/configs.mjs'
import {
  docsDir, outDir, readPages, reportMissingHooks, SNIPPETS_SOURCE, writePages, writeSnippets
} from './lib/kitchen-sink.mjs'
import { MANIFEST_FILE, writeManifest, writeReport, REPORT_FILE } from './lib/kitchen-sink-report.mjs'

const report = process.argv.includes('--report')
const bootstrapPath = process.argv.slice(2).find(arg => !arg.startsWith('--')) ?? loadEnv('development', root, '').BOOTSTRAP_PATH
if (!bootstrapPath) {
  console.error('Usage: npm run sync-kitchen-sink -- <path/to/bootstrap>  (or set BOOTSTRAP_PATH in .env.local)')
  process.exit(1)
}

const bootstrapDir = path.resolve(root, bootstrapPath)
if (!fs.existsSync(docsDir(bootstrapDir))) {
  console.error(`No Bootstrap docs found in ${docsDir(bootstrapDir)}`)
  process.exit(1)
}

// The pages as they are before the sync rewrites them.
const previous = new Map(fs.readdirSync(outDir).filter(name => name.endsWith('.html')).map(name => [name, fs.readFileSync(path.join(outDir, name), 'utf8')]))
const hadManifest = fs.existsSync(MANIFEST_FILE)

const { pages, skipped } = readPages(bootstrapDir)
for (const line of skipped) {
  console.warn(line)
}

writePages(pages)

const total = pages.reduce((sum, page) => sum + page.examples.length, 0)
const scripts = pages.filter(page => page.scripts.length > 0).length
console.log(`Wrote ${pages.length} pages (${total} examples, ${scripts} with scripts) to kitchen-sink/ from ${path.relative(root, bootstrapDir) || bootstrapDir}`)

const snippets = writeSnippets(bootstrapDir)
for (const line of snippets.warnings) {
  console.warn(line)
}

if (snippets.written) {
  console.log(`Copied ${SNIPPETS_SOURCE} to src/js/generated/snippets.js`)
}

const snippetsSource = path.join(bootstrapDir, SNIPPETS_SOURCE)
for (const line of reportMissingHooks(pages, fs.existsSync(snippetsSource) ? fs.readFileSync(snippetsSource, 'utf8') : undefined)) {
  console.warn(`Missing hooks: ${line}`)
}

writeManifest()
if (report) {
  if (hadManifest) {
    const changes = writeReport({ files: [...previous.keys()], read: file => previous.get(file) ?? null })
    const count = markup => changes.filter(change => change.markup === markup).length
    console.log(`Report in ${path.relative(root, REPORT_FILE)}: ${count('added')} added, ${count('removed')} removed, ${count('changed')} changed.`)
  } else {
    console.log('No kitchen-sink/manifest.json yet: wrote it, with no report.')
  }
}
