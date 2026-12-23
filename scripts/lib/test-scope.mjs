// What the console crawl, the smoke tests, the accessibility scan and the
// visual suite have to run for a set of changed files. A pull request that
// changes a config needs every page with that config, and one that changes a
// page needs that page with every config. The visual suite only screenshots
// the working copy, so configs don't reach it, but the working copy does.
// Anything shared, or not recognized, needs everything. Used by
// scripts/test-scope.mjs.
import fs from 'node:fs'
import path from 'node:path'
import { configsDir, root } from './configs.mjs'
import { findHtmlFiles, PAGE_GROUPS } from './pages.mjs'

// Files a suite (`console`, `smoke`, `a11y` or `visual`) can't see: docs, the
// other suites and workflows, and the scripts and allowlists that the build
// doesn't import (scripts/lib/ is). A suite's own tests/<suite>/ and workflow
// are shared, and so is what it imports from another suite (SHARED).
const noEffect = suite => [
  /\.md$/,
  /^LICENSE$/,
  new RegExp(`^\\.(claude|github)/(?!workflows/${suite}\\.yml$)`),
  /^\.(editorconfig|env\.example|gitignore)$/,
  /^reports\//,
  /^scripts\/[^/]+\.mjs$/,
  /^scripts\/templates\//,
  new RegExp(`^tests/(?!${suite}/)`),
  // A reproduction's assertion and spec: `npm run check-issues` and the
  // `issues` project run them, not these suites.
  /^issues\/[^/]+\/(assert\.js|repro\.spec\.js)$/,
  ...(suite === 'visual' ?
    [
      // The baselines are what the suite records, not what it runs.
      /^tests\/visual\/screenshots\//,
      // Screenshots only use the working copy.
      /^configs\//
    ] :
    [
      // The working copy: every page opens with it anyway.
      /^src\/styles\//
    ])
]

// What a suite imports from another suite's folder.
const SHARED = {
  visual: ['tests/a11y/focus.js']
}

// Pages outside PAGE_GROUPS, and the data and scripts only they read.
const ROOT_PAGES = {
  'index.html': '/',
  'compare.html': '/compare.html',
  'src/js/compare.js': '/compare.html',
  'src/js/token-diff.js': '/compare.html',
  'matrix.html': '/matrix.html',
  'src/js/matrix.js': '/matrix.html',
  'sizes.html': '/sizes.html',
  'sizes/history.json': '/sizes.html'
}

// Allowlists a page imports, which the patterns above would leave out.
const PAGE_DATA = {
  'scripts/known-tokens.mjs': '/pages/tokens.html'
}

const urlOf = file => `/${path.relative(root, file).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1')}`

// Pages of a folder that use `file`, like `pages/dashboard.css`: those whose
// HTML names it, or else every page next to it.
function pagesUsing(file) {
  const dir = path.dirname(path.join(root, file))
  const pages = findHtmlFiles(dir)
  const users = pages.filter(page => fs.readFileSync(page, 'utf8').includes(path.basename(file)))
  return (users.length ? users : pages).map(urlOf)
}

// `files`: paths relative to the repository root, as `git diff --name-only`
// prints them. Resolves to `{ full: true, reason }` or `{ full: false,
// configs, urls }`: the configs to open on every page, and the pages to open
// with every config.
export function testScope(files, suite) {
  const configs = new Set()
  const urls = new Set()
  const ignored = noEffect(suite)

  for (const file of files) {
    if (SHARED[suite]?.includes(file)) {
      return { full: true, reason: file }
    }

    if (file in PAGE_DATA && suite !== 'visual') {
      urls.add(PAGE_DATA[file])
      continue
    }

    if (ignored.some(pattern => pattern.test(file))) {
      continue
    }

    if (file in ROOT_PAGES) {
      urls.add(ROOT_PAGES[file])
      continue
    }

    const [top, name] = file.split('/')

    // A removed config or page has nothing left to open.
    if (top === 'configs') {
      if (fs.existsSync(path.join(configsDir, name, 'main.scss'))) {
        configs.add(name)
      }

      continue
    }

    if (PAGE_GROUPS.some(({ dir }) => dir === top)) {
      if (!fs.existsSync(path.join(root, file))) {
        continue
      }

      // A reproduction's own styles only reach its own page.
      const pages = file.endsWith('.html') ?
        [urlOf(path.join(root, file))] :
        (top === 'issues' && file.split('/').length > 2 ? findHtmlFiles(path.join(root, top, name)).map(urlOf) : pagesUsing(file))
      for (const url of pages) {
        urls.add(url)
      }

      continue
    }

    return { full: true, reason: file }
  }

  return { full: false, configs: [...configs].sort(), urls: [...urls].sort() }
}
