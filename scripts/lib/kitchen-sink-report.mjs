// What a kitchen sink sync changed: the manifest, kitchen-sink/manifest.json
// (a hash of every example's markup), and the report of the examples added,
// removed and changed since the last sync. The canary puts the report in its
// pull request. The detector is last-update.mjs's (diffSections), the one
// updates/last-update.json uses, so the two can't disagree.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { root } from './configs.mjs'
import { diffSections, sections } from './last-update.mjs'

export const MANIFEST_FILE = path.join(root, 'kitchen-sink/manifest.json')
export const REPORT_FILE = path.join(root, 'reports/kitchen-sink/report.md')

// `{ "<page>.html#<example id>": "<sha1 of the example's markup>" }`, sorted so
// it diffs cleanly. The markup itself isn't stored: the report reads the old
// markup from the pages before the sync rewrites them.
export function buildManifest() {
  const dir = path.join(root, 'kitchen-sink')
  const manifest = {}
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.html')).sort()) {
    for (const [id, body] of sections(fs.readFileSync(path.join(dir, file), 'utf8'))) {
      manifest[`${file}#${id}`] = createHash('sha1').update(body).digest('hex')
    }
  }

  return manifest
}

export function writeManifest() {
  const manifest = buildManifest()
  fs.writeFileSync(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`)
  return manifest
}

// The first difference between two markups, on one line: the part of each that
// is left once the words they share at both ends are dropped, as in
// `btn-ghost -> btn-outline`.
export function oneLineDiff(before, after) {
  const words = html => html.match(/[^\s<>="]+/g) ?? []
  const a = words(before)
  const b = words(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start++
  }

  let end = 0
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) {
    end++
  }

  const show = list => {
    const text = list.slice(start, list.length - end).join(' ')
    return text.length > 60 ? `${text.slice(0, 57)}...` : text
  }

  const [from, to] = [show(a), show(b)]
  if (from && to) {
    return `\`${from}\` -> \`${to}\``
  }

  if (to) {
    return `added \`${to}\``
  }

  return from ? `removed \`${from}\`` : 'whitespace only'
}

// The report, in Markdown. `changes` is diffSections()'s list.
export function renderReport(changes) {
  const label = ({ url, id }) => `\`${url.replace('/kitchen-sink/', '')}#${id}\``
  const groups = [
    ['added', 'Added'],
    ['removed', 'Removed'],
    ['changed', 'Changed']
  ]
  if (changes.length === 0) {
    return '### Kitchen sink examples\n\nNo example was added, removed or changed.\n'
  }

  const lines = ['### Kitchen sink examples', '', `${changes.length} ${changes.length === 1 ? 'example' : 'examples'} added, removed or changed. A changed example can leave a screen that copies its markup out of date.`]
  for (const [markup, title] of groups) {
    const list = changes.filter(change => change.markup === markup)
    if (list.length > 0) {
      lines.push('', `**${title} (${list.length})**`, '', ...list.map(change => `- ${label(change)}${markup === 'changed' ? `: ${oneLineDiff(change.before, change.after)}` : ''}`))
    }
  }

  return `${lines.join('\n')}\n`
}

// Writes the report of the kitchen sink on disk against `before` (the pages
// as they were, `{ files, read }`). Returns the changes.
export function writeReport(before) {
  const changes = diffSections(before)
  fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true })
  fs.writeFileSync(REPORT_FILE, renderReport(changes))
  return changes
}
