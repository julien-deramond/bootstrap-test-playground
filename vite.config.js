import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { DEFAULT_PREFIX, readPrefix } from './postcss.config.js'
import { bootstrapSource, gitDir } from './scripts/lib/bootstrap.mjs'
import { readBootstrapIndex } from './scripts/lib/class-index.mjs'
import { compileStyles, configChanges } from './scripts/lib/config-diff.mjs'
import {
  CATEGORIES, configDir, listConfigs, NAME_PATTERN, readKnownGaps, refuseSaveRequest, saveConfig
} from './scripts/lib/configs.mjs'
import { buildDist } from './scripts/lib/dist.mjs'
import { EXPORT_FILES, exportIssue, listReproductions } from './scripts/lib/export-issue.mjs'
import {
  docsDir, SECTIONS, SNIPPETS_SOURCE, syncPage, writeSnippets
} from './scripts/lib/kitchen-sink.mjs'
import { collectPages, findHtmlFiles, PAGE_GROUPS } from './scripts/lib/pages.mjs'
import knownThemes from './scripts/known-themes.mjs'
import { themePartials } from './scripts/lib/themes.mjs'
import { readsIn } from './scripts/lib/token-audit.mjs'
import { readTokenMaps, tokenMapIndex } from './scripts/lib/token-maps.mjs'
import { tokenSources } from './scripts/lib/token-sources.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))

// Pages link to each other with root-relative URLs (`href="/pages/…"`). Vite
// prefixes the assets it processes with `base`, but not links, so builds
// served from a subfolder (GitHub Pages) prefix the remaining ones here.
function prefixRootUrls(base) {
  return {
    name: 'prefix-root-urls',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace(/\b(href|src|action)="\/(?!\/)([^"]*)"/g, (match, attribute, url) =>
        (`/${url}`).startsWith(base) ? match : `${attribute}="${base}${url}"`)
    }
  }
}

// Every page loads public/playground-prefs.js first in its <head>. This inlines
// it: in WebKit, an external classic script there gives a page with a drop-down
// `<select>` a `getComputedStyle(document.body)` that inherits nothing from
// `<html>` (no tokens, default font and color), although the page renders fine,
// so checks that read the body's style fail. An inline script doesn't. See #240.
function inlinePrefsScript(base) {
  const tag = '<script src="/playground-prefs.js"></script>'
  const file = path.join(root, 'public/playground-prefs.js')

  return {
    name: 'inline-prefs-script',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(tag)) {
          return html
        }

        const code = fs.readFileSync(file, 'utf8')
        if (/<\/script|<!--/i.test(code)) {
          throw new Error('public/playground-prefs.js can\'t contain "</script" or "<!--" once inlined')
        }

        return html.replace(tag, () => `<script>\nwindow.playgroundBase = ${JSON.stringify(base)};\n${code}</script>`)
      }
    }
  }
}

// Reproductions made by `npm run import-issue` hold an upstream issue's
// content, which anyone can write. They carry a `playground-imported` marker
// until someone has reviewed them, and builds (so CI, the suites and the
// deploy) refuse them until then. `npm run dev` still serves them, for the
// review. See "Importing an upstream issue" in docs/pages.md.
function rejectUnreviewedImports() {
  return {
    name: 'reject-unreviewed-imports',
    apply: 'build',
    buildStart() {
      const issuesDir = path.join(root, 'issues')
      const unreviewed = fs.readdirSync(issuesDir)
        .map(name => path.join('issues', name, 'index.html'))
        .filter(file => fs.existsSync(path.join(root, file)) && /<meta name="playground-imported"/.test(fs.readFileSync(path.join(root, file), 'utf8')))
      if (unreviewed.length > 0) {
        this.error(`Unreviewed imports: ${unreviewed.join(', ')}. Review each page, then remove its \`playground-imported\` marker (see "Importing an upstream issue" in docs/pages.md).`)
      }
    }
  }
}

// Vite replaces `<link data-playground-styles="main" href="/src/styles/main.scss">`
// with a bare link to the compiled asset, which breaks config switching in
// builds. This puts the attribute back on the matching compiled link.
//
// The match goes by the asset's `names`, not its file name: the bundler merges
// stylesheets with identical content into one asset, named after the first one
// it meets, but keeps every source's name in `names`. An unchanged
// reproduction's `./main.scss` turns the default `main.scss` into
// `assets/index-<hash>.css` (#299).
function keepStyleMarkers() {
  return {
    name: 'keep-style-markers',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { filename, bundle }) {
        const source = fs.readFileSync(filename, 'utf8')
        for (const [link] of source.matchAll(/<link\b[^>]*\bdata-playground-styles="[^"]*"[^>]*>/g)) {
          const key = link.match(/data-playground-styles="([^"]*)"/)[1]
          const name = `${path.parse(link.match(/href="([^"]*)"/)[1]).name}.css`
          const matches = [...html.matchAll(/<link rel="stylesheet"(?=[^>]*href="[^"]*?(assets\/[^"]+\.css)")/g)]
            .filter(([, fileName]) => bundle[fileName]?.names?.includes(name))
          if (matches.length !== 1) {
            throw new Error(`keep-style-markers: ${path.relative(root, filename)} has ${matches.length} compiled stylesheets from a ${name}, expected 1 for data-playground-styles="${key}"`)
          }

          const [{ 0: tag, index }] = matches
          html = `${html.slice(0, index + tag.length)} data-playground-styles="${key}"${html.slice(index + tag.length)}`
        }

        return html
      }
    }
  }
}

// The exports of each reproduction, for upstream maintainers (see
// scripts/lib/export-issue.mjs): `issues/<name>/export.html`, the page as one
// HTML file, and `issues/<name>/stackblitz.json`, the Vite project the toolbar
// opens in StackBlitz. The dev server makes them on request, from the current
// files; builds write them next to every reproduction, so the toolbar's
// buttons work on GitHub Pages too.
function issueExports(env, bootstrap) {
  const files = Object.entries(EXPORT_FILES)
  const render = (kind, { html, project }) => (kind === 'html' ? html : JSON.stringify(project))

  return {
    name: 'issue-exports',
    configureServer(server) {
      const { base } = server.config
      server.middlewares.use(async (request, response, next) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
        const [, name, fileName] = pathname.startsWith(base) ? /^issues\/([a-z0-9][a-z0-9-]*)\/([\w.-]+)$/.exec(pathname.slice(base.length)) ?? [] : []
        const kind = files.find(([, file]) => file === fileName)?.[0]
        if (!kind || !listReproductions().includes(name)) {
          next()
          return
        }

        try {
          // Read again: a local checkout's commit or dirty state may have changed.
          const result = await exportIssue(name, { bootstrap: bootstrapSource(env) })
          for (const warning of result.warnings) {
            server.config.logger.warn(`Export of issues/${name}/: ${warning}`, { timestamp: true })
          }

          response.setHeader('Content-Type', kind === 'html' ? 'text/html; charset=utf-8' : 'application/json')
          response.end(render(kind, result))
        } catch (error) {
          response.statusCode = 500
          response.setHeader('Content-Type', 'text/plain; charset=utf-8')
          response.end(error.message)
        }
      })
    },
    async generateBundle() {
      const results = await Promise.all(listReproductions().map(async name => [name, await exportIssue(name, { bootstrap })]))
      for (const [name, result] of results) {
        for (const [kind, file] of files) {
          this.emitFile({ type: 'asset', fileName: `issues/${name}/${file}`, source: render(kind, result) })
        }
      }
    }
  }
}

// What each config changes against `default`, for the toolbar's "What it
// changes" list (see scripts/lib/config-diff.mjs): `configs/<name>/changes.json`,
// and `src/styles/changes.json` for the working copy. Like `issueExports`, the
// dev server computes them on request from the current files, and builds write
// one per config, so the list works on GitHub Pages too. They stay out of
// `virtual:playground-configs`, which every page loads: compiling every config
// takes seconds.
function configChangesData(env, bootstrap) {
  const nameOf = file => (file === 'src/styles/changes.json' ? 'working' : /^configs\/([a-z0-9][a-z0-9-]*)\/changes\.json$/.exec(file)?.[1])
  const fileOf = name => (name === 'working' ? 'src/styles/changes.json' : `configs/${name}/changes.json`)
  const bootstrapDir = source => source.dir ?? path.join(root, 'node_modules/bootstrap')

  return {
    name: 'config-changes',
    configureServer(server) {
      const { base } = server.config
      server.middlewares.use(async (request, response, next) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
        const name = pathname.startsWith(base) ? nameOf(pathname.slice(base.length)) : undefined
        if (!name || (name !== 'working' && listConfigs().every(config => config.name !== name))) {
          next()
          return
        }

        try {
          // Read again: a local checkout may have moved.
          const changes = await configChanges(name, { bootstrapDir: bootstrapDir(bootstrapSource(env)) })
          response.setHeader('Content-Type', 'application/json')
          response.setHeader('Cache-Control', 'no-store')
          response.end(JSON.stringify(changes))
        } catch (error) {
          response.statusCode = 500
          response.setHeader('Content-Type', 'text/plain; charset=utf-8')
          response.end(error.sassMessage ?? error.message)
        }
      })
    },
    async generateBundle() {
      const names = ['working', ...listConfigs().map(config => config.name)]
      const options = { bootstrapDir: bootstrapDir(bootstrap) }
      options.defaults = await compileStyles(configDir('default'), options)
      const results = await Promise.all(names.map(async name => [name, await configChanges(name, options)]))
      for (const [name, changes] of results) {
        this.emitFile({ type: 'asset', fileName: fileOf(name), source: JSON.stringify(changes) })
      }
    }
  }
}

// The token editor's "Save as config" (src/js/token-editor.js), in dev only:
// `POST <base>__playground/save-config` with `{ name, from, layers, tokensCss,
// description, category, force }` runs saveConfig() (scripts/lib/configs.mjs),
// like `npm run save-config` but from the config being viewed. It writes
// files from a browser request, so refuseSaveRequest() lets only the dev
// server's own pages through. An existing config answers 409 until the panel
// confirms the overwrite with `force`.
function saveConfigEndpoint() {
  const send = (response, status, body) => {
    response.statusCode = status
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify(body))
  }

  return {
    name: 'save-config-endpoint',
    apply: 'serve',
    configureServer(server) {
      const url = `${server.config.base}__playground/save-config`
      server.middlewares.use(async (request, response, next) => {
        if (new URL(request.url, 'http://localhost').pathname !== url) {
          next()
          return
        }

        const refusal = refuseSaveRequest({
          method: request.method, contentType: request.headers['content-type'], origin: request.headers.origin, host: request.headers.host
        })
        if (refusal) {
          send(response, 403, { error: refusal })
          return
        }

        let body = ''
        for await (const chunk of request) {
          body += chunk
          if (body.length > 1_000_000) {
            send(response, 413, { error: 'Too large' })
            return
          }
        }

        let options
        try {
          const {
            name, from, layers, tokensCss, description, category, force
          } = JSON.parse(body)
          options = {
            name: String(name ?? ''), from: String(from ?? 'working'), layers: Array.isArray(layers) ? layers.map(String) : [], tokensCss: String(tokensCss ?? ''), description: String(description ?? ''), category: String(category ?? ''), force: force === true
          }
        } catch {
          send(response, 400, { error: 'Invalid JSON' })
          return
        }

        if (!options.force && fs.existsSync(configDir(options.name)) && NAME_PATTERN.test(options.name)) {
          send(response, 409, { error: `configs/${options.name}/ already exists`, exists: true })
          return
        }

        try {
          const { isNew } = saveConfig(options)
          server.config.logger.info(`Token editor: saved configs/${options.name}/ from ${[options.from === 'working' ? 'src/styles/' : `configs/${options.from}/`, ...options.layers.map(layer => `configs/${layer}/tokens.css`)].join(' + ')}`, { timestamp: true })
          send(response, 200, { name: options.name, isNew })
        } catch (error) {
          send(response, 400, { error: error.message })
        }
      })
    }
  }
}

// Exposes these virtual modules:
// - `virtual:playground-pages`: every page, for the home and compare pages and
//   the page switcher, with the Bootstrap classes its markup uses. `tokens`
//   maps each component token (`alert-padding-x`) to the classes declaring it,
//   the ones pages use, so a search for the token finds them.
// - `virtual:playground-configs`: every saved config in configs/, with its
//   description, category, known gaps and whether it's tokens only (from its
//   README.md and files), and the URLs of its compiled `main.scss` and
//   `tokens.css` (hashed assets in builds). `categories` lists the categories
//   in order, and `workingPrefix` is the custom property prefix of the working
//   copy, as each config has its `prefix`.
// - `virtual:theme-partials`: every component partial of the Bootstrap under
//   test, with whether it reads a `--theme-*` token (scripts/lib/themes.mjs),
//   for pages/theme-matrix.html. Computed here rather than committed, so a
//   BOOTSTRAP_PATH checkout or a `--pr` build gets its own list.
// - `virtual:playground-tokens`: every declaration of configs/default that
//   defines or reads a custom property, with its Sass `file:line`, cascade
//   layer and at-rules (scripts/lib/token-sources.mjs), for pages/tokens.html,
//   the only page that imports it: with PostCSS, that page's script is about
//   700 KB, 75 KB gzipped. Compiled from the Sass like `npm run audit-tokens`,
//   not read from dist, which can lag behind with BOOTSTRAP_PATH.
// - `virtual:playground-token-maps`: Bootstrap's component token maps and the
//   rules of configs/default that each one writes (scripts/lib/token-maps.mjs),
//   from the same compile, for the token editor's Component tab, which loads it
//   when it exports.
function playgroundData(base, distDir, bootstrap) {
  const bootstrapDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')
  // One compile of configs/default for both token modules, until a source changes.
  let defaultTokens
  const collectDefault = () => {
    const folder = path.join(root, 'configs/default')
    defaultTokens ??= tokenSources({ bootstrapDir, folders: [folder] }).collect(folder)
    return defaultTokens
  }

  const modules = {
    'virtual:playground-pages'() {
      const { classes, tokens } = readBootstrapIndex(distDir)
      const groups = collectPages(base, { bootstrapClasses: classes })
      const used = new Set(groups.flatMap(({ pages }) => pages.flatMap(page => page.classes.map(([name]) => name))))
      const tokenClasses = Object.fromEntries([...tokens]
        .map(([name, owners]) => [name, [...owners].filter(owner => used.has(owner))])
        .filter(([, owners]) => owners.length > 0))
      return `export const tokens = ${JSON.stringify(tokenClasses)}\nexport default ${JSON.stringify(groups)}`
    },
    'virtual:playground-configs'() {
      const configs = listConfigs()
      const imports = configs.map(({ name }, index) => [
        `import main${index} from '/configs/${name}/main.scss?url'`,
        `import tokens${index} from '/configs/${name}/tokens.css?url'`
      ].join('\n')).join('\n')
      const entries = configs.map(({ name, ...data }, index) =>
        `{ ...${JSON.stringify({ name, ...data, gaps: readKnownGaps(path.join(root, 'configs', name)) })}, main: main${index}, tokens: tokens${index} }`)
      const workingPrefix = readPrefix(fs.readFileSync(path.join(root, 'src/styles/main.scss'), 'utf8')) ?? DEFAULT_PREFIX
      return `${imports}\nexport const categories = ${JSON.stringify(CATEGORIES)}\nexport const workingPrefix = ${JSON.stringify(workingPrefix)}\nexport default [${entries.join(', ')}]`
    },
    'virtual:theme-partials'() {
      // Each partial that reads no theme token carries its scripts/known-themes.mjs
      // entry (`reason` or `issue`), which the page shows next to its rows.
      const partials = themePartials(bootstrapDir).map(partial => {
        const known = knownThemes.find(({ partial: name }) => name === partial.name)
        return known ? { ...partial, reason: known.reason, issue: known.issue } : partial
      })
      return `export default ${JSON.stringify(partials)}`
    },
    async 'virtual:playground-tokens'() {
      const { records, prefix } = await collectDefault()
      // `[prop, value, selector, where, definedWhere, layer, context]`. A
      // declaration that only reads tokens keeps only its `var()` calls.
      const rows = records.map(({
        prop, value, selector, where, definedWhere, layer, context
      }) => [
        prop,
        prop.startsWith('--') ? value : readsIn(value).map(({ name, fallback }) => `var(${name}${fallback ? ',' : ''})`).join(' '),
        selector,
        where,
        definedWhere ?? '',
        layer,
        context
      ])
      return `export const prefix = ${JSON.stringify(prefix)}\nexport const bootstrap = ${JSON.stringify(bootstrap.label)}\nexport default ${JSON.stringify(rows)}`
    },
    async 'virtual:playground-token-maps'() {
      const { records, unprefix } = await collectDefault()
      const maps = readTokenMaps(bootstrapDir)
      const rules = tokenMapIndex(records, { maps, unprefix })
      return `export default ${JSON.stringify({ maps: Object.fromEntries(Object.entries(maps).map(([name, { at, keys }]) => [name, { at, keys }])), rules })}`
    }
  }

  return {
    name: 'playground-data',
    resolveId: source => (source in modules ? `\0${source}` : null),
    load: id => (id.startsWith('\0') ? modules[id.slice(1)]?.() ?? null : null),
    configureServer(server) {
      const invalidate = () => {
        defaultTokens = undefined
        for (const id of Object.keys(modules)) {
          const mod = server.moduleGraph.getModuleById(`\0${id}`)
          if (mod) {
            server.moduleGraph.invalidateModule(mod)
          }
        }
      }

      // Reload when pages or configs are added, renamed or removed.
      const refresh = file => {
        const relative = path.relative(root, file)
        if (!file.endsWith('.html') && !relative.startsWith('configs')) {
          return
        }

        invalidate()
        server.ws.send({ type: 'full-reload' })
      }

      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('unlinkDir', refresh)
      server.watcher.on('change', file => {
        if (file.endsWith('.scss') && file.startsWith(path.join(bootstrapDir, 'scss'))) {
          // A partial of a local checkout may read a theme token now.
          invalidate()
        } else if (/\.(scss|css)$/.test(file) && path.relative(root, file).startsWith(path.join('configs', 'default') + path.sep)) {
          // The default config's tokens, for pages/tokens.html.
          invalidate()
        } else if (file.endsWith('README.md') && path.relative(root, file).startsWith('configs')) {
          refresh(file)
        } else if (file.endsWith('.html')) {
          // A page's title, description or tags may have changed. The next
          // load picks them up; the edited page reloads on its own.
          invalidate()
        }
      })
    }
  }
}

// `virtual:bootstrap-source` describes where Bootstrap comes from, for the
// toolbar, the home page and the reproductions: `{ label, path, url, sha, dirty }` (see
// scripts/lib/bootstrap.mjs). Its `onChange(listener)` hears updates in dev.
//
// With a BOOTSTRAP_PATH checkout, the dev server also:
// - reads the checkout's branch, commit and dirty state again when its git
//   metadata or a file the playground uses changes, and pushes the new label to
//   open pages, without a reload;
// - resyncs a kitchen sink page when its docs MDX file changes, like
//   `npm run sync-kitchen-sink` for that page only. Vite then reloads it.
function bootstrapSourceData(env, initial) {
  const id = 'virtual:bootstrap-source'
  let source = initial
  const code = () => `const source = ${JSON.stringify({
    label: source.label, path: source.path, url: source.url, sha: source.sha, dirty: source.dirty
  })}
const listeners = new Set()
export const onChange = listener => listeners.add(listener)
if (import.meta.hot) {
  import.meta.hot.on('playground:bootstrap-source', data => {
    Object.assign(source, data)
    for (const listener of listeners) listener(source)
  })
}
export default source`

  return {
    name: 'bootstrap-source',
    resolveId: request => (request === id ? `\0${id}` : null),
    load: request => (request === `\0${id}` ? code() : null),
    configureServer(server) {
      const { dir } = source
      if (!dir) {
        return
      }

      let timer
      const refresh = () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          const next = bootstrapSource(env)
          if (next.label === source.label && next.url === source.url && next.sha === source.sha && next.dirty === source.dirty) {
            return
          }

          source = next
          const mod = server.moduleGraph.getModuleById(`\0${id}`)
          if (mod) {
            server.moduleGraph.invalidateModule(mod)
          }

          server.config.logger.info(`Bootstrap source: ${source.label}`, { timestamp: true })
          server.ws.send({
            type: 'custom', event: 'playground:bootstrap-source', data: {
              label: source.label, url: source.url, sha: source.sha, dirty: source.dirty
            }
          })
        }, 300)
      }

      // Vite's watcher ignores .git/, so git metadata (HEAD, index, refs
      // written by checkout, commit, stash…) gets a watcher of its own.
      const git = gitDir(dir)
      if (git) {
        const watcher = fs.watch(git, (event, file) => {
          if (!file?.endsWith('.lock')) {
            refresh()
          }
        })
        server.httpServer?.on('close', () => watcher.close())
      }

      const docs = docsDir(dir)
      const watchDocs = fs.existsSync(docs)
      if (watchDocs) {
        server.watcher.add([...SECTIONS.map(({ dir: section }) => path.join(docs, section)), path.join(dir, SNIPPETS_SOURCE)])
      }

      const onFile = file => {
        if (!file.startsWith(dir + path.sep)) {
          return
        }

        refresh()
        if (watchDocs && file === path.join(dir, SNIPPETS_SOURCE)) {
          const { written, warnings } = writeSnippets(dir)
          server.config.logger.info(`Kitchen sink: ${SNIPPETS_SOURCE} → ${written ? 'src/js/generated/snippets.js' : 'unchanged'}`, { timestamp: true })
          for (const line of warnings) {
            server.config.logger.warn(line, { timestamp: true })
          }

          return
        }

        const mdx = path.relative(docs, file)
        const [section, name, ...rest] = mdx.split(path.sep)
        if (!watchDocs || rest.length > 0 || !name?.endsWith('.mdx') || SECTIONS.every(entry => entry.dir !== section)) {
          return
        }

        try {
          const { written, removed, skipped } = syncPage(dir, mdx)
          const files = [...written, ...removed.map(entry => `${entry} (removed)`)].map(entry => path.relative(root, entry))
          server.config.logger.info(`Kitchen sink: ${mdx} → ${files.length > 0 ? files.join(', ') : 'unchanged'}`, { timestamp: true })
          for (const line of skipped) {
            server.config.logger.warn(line, { timestamp: true })
          }
        } catch (error) {
          server.config.logger.error(`Kitchen sink: could not sync ${mdx}: ${error.message}`, { timestamp: true })
        }
      }

      server.watcher.on('add', onFile)
      server.watcher.on('change', onFile)
      server.watcher.on('unlink', onFile)
    }
  }
}

// Bootstrap's dist files, built from the source under test (see
// scripts/lib/dist.mjs): the committed ones only follow releases. Outside CI, a
// failed build (offline on the first run after an update, say) falls back to
// the committed files with a warning, so the dev server still starts.
async function builtDist(bootstrap) {
  const sourceDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')
  try {
    return await buildDist(sourceDir)
  } catch (error) {
    if (process.env.CI) {
      throw error
    }

    console.warn(`Can't build Bootstrap's dist, using the committed one: ${error.message}`)
    return sourceDir
  }
}

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, root, '')
  const bootstrap = bootstrapSource(env)
  const dist = await builtDist(bootstrap)
  // BASE_PATH serves a build from a subfolder, like `/repo-name/` on GitHub Pages.
  const base = env.BASE_PATH || '/'

  // Same floors as Bootstrap's `.browserslistrc`. Lower targets make Lightning
  // CSS rewrite `light-dark()` during minification, which breaks `data-bs-theme`.
  const cssTarget = ['chrome130', 'edge130', 'firefox132', 'safari18']

  const input = {
    main: path.join(root, 'index.html'),
    compare: path.join(root, 'compare.html'),
    matrix: path.join(root, 'matrix.html'),
    sizes: path.join(root, 'sizes.html'),
    ...Object.fromEntries(PAGE_GROUPS.flatMap(({ dir }) =>
      findHtmlFiles(path.join(root, dir)).map(file => [path.relative(root, file).replace(/\.html$/, ''), file])
    ))
  }

  return {
    appType: 'mpa',
    base,
    resolve: {
      // `import 'bootstrap'` (`?js=dist`) and `bootstrap/dist/…` (`?css=dist`)
      // load the built dist; the sources come from node_modules or BOOTSTRAP_PATH.
      alias: [
        { find: /^bootstrap$/, replacement: path.join(dist, 'js/dist/index.js') },
        // The docs' snippets.js (src/js/generated/) imports Bootstrap from `@bootstrap`.
        { find: /^@bootstrap$/, replacement: path.join(root, 'src/js/snippets-shim.js') },
        { find: /^bootstrap\/(dist|js\/dist)\//, replacement: `${dist}/$1/` },
        ...(bootstrap.dir ? [{ find: /^bootstrap\//, replacement: `${bootstrap.dir}/` }] : [])
      ],
      // Always use this project's copies of Bootstrap's peer dependencies, even
      // when Bootstrap itself comes from a local checkout.
      dedupe: ['@floating-ui/dom', 'vanilla-calendar-pro']
    },
    css: {
      devSourcemap: true
    },
    server: {
      // PORT lets tools that manage dev servers pick a free port.
      port: Number(process.env.PORT) || 5173,
      // Builds of Bootstrap's dist and fetched commits never change once written.
      watch: { ignored: ['**/.cache/**'] },
      fs: {
        allow: [root, ...(bootstrap.dir ? [bootstrap.dir] : [])]
      }
    },
    build: {
      target: cssTarget,
      cssTarget,
      rolldownOptions: { input }
    },
    plugins: [rejectUnreviewedImports(), inlinePrefsScript(base), issueExports(env, bootstrap), configChangesData(env, bootstrap), saveConfigEndpoint(), playgroundData(base, dist, bootstrap), bootstrapSourceData(env, bootstrap), keepStyleMarkers(), ...(base === '/' ? [] : [prefixRootUrls(base)])]
  }
})
