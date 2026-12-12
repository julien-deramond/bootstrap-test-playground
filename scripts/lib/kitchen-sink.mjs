// Generates kitchen-sink/*.html from the live examples in Bootstrap's docs
// (site/src/content/docs/{components,forms}/*.mdx), kitchen-sink/<page>.js from
// the `<script>` blocks of the same MDX files, and src/js/generated/snippets.js
// from the docs' demo wiring (site/src/assets/partials/snippets.js). Used by
// scripts/sync-kitchen-sink.mjs, and by vite.config.js to resync a page in dev
// when its MDX file changes in a BOOTSTRAP_PATH checkout.
//
// Everything around the examples (header, navigation, example headings) carries
// `data-playground-chrome`, so `?chrome=0` can hide it (see playground-prefs.js).

import fs from 'node:fs'
import path from 'node:path'
import { liveToasts } from '../../src/js/examples.js'
import { root } from './configs.mjs'
import { renderPlaceholder } from './placeholder.mjs'

export const outDir = path.join(root, 'kitchen-sink')
export const SECTIONS = [
  { dir: 'components', label: 'Components' },
  { dir: 'forms', label: 'Forms' },
  { dir: 'content', label: 'Content' },
  { dir: 'helpers', label: 'Helpers' },
  { dir: 'layout', label: 'Layout' },
  { dir: 'utilities', label: 'Utilities' },
  { dir: 'customize', label: 'Customize' }
]

export const docsDir = bootstrapDir => path.join(bootstrapDir, 'site/src/content/docs')
export const pageFile = ({ section, slug }) => path.join(outDir, `${section}-${slug}.html`)
export const pageScriptFile = ({ section, slug }) => path.join(outDir, `${section}-${slug}.js`)
const pageScriptUrl = page => `/kitchen-sink/${path.basename(pageScriptFile(page))}`

// The docs' demo wiring, copied as is. It imports Bootstrap from `@bootstrap`,
// which src/js/snippets-shim.js stands in for.
export const SNIPPETS_SOURCE = 'site/src/assets/partials/snippets.js'
export const snippetsFile = path.join(root, 'src/js/generated/snippets.js')
export const shimFile = path.join(root, 'src/js/snippets-shim.js')

// Stand-ins for the helpers available inside the docs' MDX expressions.
// site/data/*.yml files are flat lists of maps, so a tiny parser is enough.
function readYamlList(bootstrapDir, file) {
  const items = []
  for (const line of fs.readFileSync(path.join(bootstrapDir, 'site/data', file), 'utf8').split('\n')) {
    const match = line.match(/^(- | {2})([\w-]+):\s*(.*)$/)
    if (!match) {
      continue
    }

    if (match[1] === '- ') {
      items.push({})
    }

    items.at(-1)[match[2]] = match[3].replace(/^(['"])(.*)\1$/, '$2')
  }

  return items
}

const capitalize = value => value.charAt(0).toUpperCase() + value.slice(1)
function createGetData(bootstrapDir) {
  const docsData = {
    'theme-colors': readYamlList(bootstrapDir, 'theme-colors.yml').map(color => ({ title: capitalize(color.name), ...color })),
    breakpoints: readYamlList(bootstrapDir, 'breakpoints.yml')
  }

  return type => {
    if (!docsData[type]) {
      throw new Error(`getData('${type}') is not supported`)
    }

    return docsData[type]
  }
}

// Bootstrap's docs read this key as is
// eslint-disable-next-line camelcase
const getConfig = () => ({ docs_version: 'current' })

// Reads the JS expression in `code={...}`, starting right after the `{`.
export function readExpression(source, start) {
  const templateDepths = []
  let depth = 1
  let inTemplate = false

  for (let i = start; i < source.length; i++) {
    const char = source[i]

    if (inTemplate) {
      if (char === '\\') {
        i++
      } else if (char === '`') {
        inTemplate = false
      } else if (char === '$' && source[i + 1] === '{') {
        templateDepths.push(depth)
        depth++
        inTemplate = false
        i++
      }

      continue
    }

    switch (char) {
      case '`': {
        inTemplate = true

        break
      }

      case '"':
      case '\'': {
        for (i++; source[i] !== char; i++) {
          if (source[i] === '\\') {
            i++
          }
        }

        break
      }

      case '{': {
        depth++

        break
      }

      case '}': {
        depth--
        if (templateDepths.length > 0 && depth === templateDepths.at(-1)) {
          templateDepths.pop()
          inTemplate = true
        } else if (depth === 0) {
          return source.slice(start, i)
        }

        break
      }
    // No default
    }
  }

  throw new Error('Unterminated code={...} expression')
}

export function parseAttributes(source) {
  const attributes = {}
  for (const [, name, quoted, expression] of source.matchAll(/([\w-]+)=(?:"([^"]*)"|\{([^}]*)\})/g)) {
    attributes[name] = quoted ?? (expression === 'false' ? false : expression)
  }

  return attributes
}

function renderCloseButton(attributes) {
  const classes = ['btn-close', attributes.class].filter(Boolean).join(' ')
  const dismiss = attributes.dismiss ? ` data-bs-dismiss="${attributes.dismiss}"` : ''
  const target = attributes.target ? ` data-bs-target="${attributes.target}"` : ''
  return `<button type="button" class="${classes}"${dismiss}${target} aria-label="Close"></button>`
}

function dedent(html) {
  const lines = html.split('\n')
  const indents = lines.slice(1).filter(line => line.trim()).map(line => line.match(/^ */)[0].length)
  const shift = indents.length > 0 ? Math.min(...indents) : 0
  return [lines[0], ...lines.slice(1).map(line => line.slice(shift))].join('\n')
}

export function cleanHtml(html) {
  return dedent(html)
    .replace(/<Placeholder\s+([^>]*?)\/>/g, (match, attrs) => renderPlaceholder(parseAttributes(attrs)))
    .replace(/<CloseButton\s*([^>]*?)\/>/g, (match, attrs) => renderCloseButton(parseAttributes(attrs)))
    .replace(/\/docs\/[^/]+\/assets\/brand\/bootstrap-logo\.svg/g, '/favicon.svg')
    .replace(/\[\[docsref:([^\]]*)\]\]/g, '#')
    .replace(/\[\[config:[^\]]*\]\]/g, '')
    .trim()
}

const escapeHtml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const plainText = markdown => markdown.replace(/`([^`]*)`/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^["']|["']$/g, '')
const slugify = value => value.toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')
const indent = (html, spaces) => html.split('\n').map(line => (line ? ' '.repeat(spaces) + line : line)).join('\n')

// The ids that an example opens: the targets of its toggles
// (`data-bs-target="#id"`, or `href="#id"` on a `data-bs-toggle` element), and
// the toasts that src/js/examples.js shows from its buttons by id.
const exampleTargets = html => [
  ...[...html.matchAll(/<[^>]*\sdata-bs-toggle="[^"]*"[^>]*>/g)]
    .map(([tag]) => (tag.match(/\sdata-bs-target="#([^"]+)"/) ?? tag.match(/\shref="#([^"]+)"/))?.[1]),
  ...[...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => liveToasts[id])
].filter(Boolean)

// Reads the element that starts at `start` in `source`, up to its matching
// closing tag.
function readElement(source, start, name) {
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, 'g')
  tags.lastIndex = start
  let depth = 0
  for (const match of source.matchAll(tags)) {
    depth += match[1] ? -1 : 1
    if (depth === 0) {
      return source.slice(start, match.index + match[0].length)
    }
  }

  throw new Error(`Unterminated <${name}>`)
}

// Some examples open an element that the MDX writes as raw HTML outside any
// <Example>, like the sized dialogs of dialog.mdx or the live toast of
// toasts.mdx. Appends the top-level element that holds each one (the live
// toast's positioned container, for example) to the first example that targets
// it, so its trigger opens something. `prose` is the MDX source with the
// examples and code blocks blanked out. The appended element carries
// `data-playground-attached`: on the docs site it sits outside the example
// frame, which src/js/main.js recreates for snippets.js (the live toast isn't
// one of the static toasts it shows).
function attachTargets(examples, prose, source) {
  const missing = []
  const ids = new Set(examples.flatMap(({ html }) => [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)))
  for (const example of examples) {
    for (const id of exampleTargets(example.html).filter(target => !ids.has(target))) {
      const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const target = prose.search(new RegExp(`<[a-z][\\w-]*\\b[^>]*\\sid="${escaped}"`))
      const top = target === -1 ? undefined : [...prose.matchAll(/^<([a-z][\w-]*)\b/gm)].findLast(match => match.index <= target)
      const element = top && readElement(source, top.index, top[1])
      if (element && top.index + element.length > target) {
        example.html += `\n\n${cleanHtml(element).replace(/^<[a-z][\w-]*/, '$& data-playground-attached')}`
      } else {
        missing.push(`#${id}`)
      }

      ids.add(id)
    }
  }

  return missing
}

// `<Table>` and `<BsTable>` wrap a markdown table, so they hold no live HTML
// example. Counted outside code fences, to be logged as skipped.
export function countMarkdownTables(source) {
  const prose = source.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '')
  return (prose.match(/<(?:Bs)?Table\b/g) ?? []).length
}

export function extractExamples(source, getData) {
  const examples = []
  const skipped = []
  const blank = (text, start, end) => text.slice(0, start) + text.slice(start, end).replace(/[^\n]/g, ' ') + text.slice(end)
  let prose = source.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, block => block.replace(/[^\n]/g, ' '))
  let index = 0

  // `<ResizableExample>` takes the same `code={…}` as `<Example>`; only the
  // markup is kept, not the docs' resize handle.
  const exampleTag = /<(?:Resizable)?Example\b/g
  while (true) {
    exampleTag.lastIndex = index
    const match = exampleTag.exec(source)
    if (!match) {
      break
    }

    index = match.index
    const codeIndex = source.indexOf('code={', index)
    if (codeIndex === -1) {
      break
    }

    const expression = readExpression(source, codeIndex + 6)
    const expressionEnd = codeIndex + 6 + expression.length
    const tagEnd = source.indexOf('/>', expressionEnd)
    const tag = source.slice(index, codeIndex) + source.slice(expressionEnd, tagEnd)
    prose = blank(prose, index, tagEnd)
    index = expressionEnd

    const heading = [...source.slice(0, index).matchAll(/^#{2,3} (.+)$/gm)].at(-1)?.[1] ?? 'Example'
    try {
      // eslint-disable-next-line no-new-func
      let html = new Function('getData', 'getConfig', `return (${expression})`)(getData, getConfig)
      if (Array.isArray(html)) {
        html = html.join('\n')
      }

      examples.push({ heading, className: tag.match(/class="([^"]*)"/)?.[1] ?? '', html: cleanHtml(html) })
    } catch (error) {
      skipped.push(`${heading} (${error.message})`)
    }
  }

  const missing = attachTargets(examples, prose, source)
  if (missing.length > 0) {
    skipped.push(`the targets of ${missing.join(', ')} (not found in the MDX)`)
  }

  const scripts = []
  for (const { code, error } of extractScripts(prose, source, getData)) {
    if (error) {
      skipped.push(`a <script> block (${error})`)
    } else {
      scripts.push(code)
    }
  }

  return { examples, skipped, scripts }
}

// The page's own `<script>` blocks, which the docs run on the page, like the
// RTL switch of customize/rtl.mdx: those written at the start of a line in
// the MDX's prose, so neither code samples (in fences or examples, blanked
// in `prose`) nor scripts that load a file (`src`) or aren't JavaScript
// (`type="importmap"`). A body written as an MDX expression,
// `<script>{`…`}</script>`, is evaluated like an example's code.
function extractScripts(prose, source, getData) {
  const scripts = []
  for (const match of prose.matchAll(/^<script\b([^>]*)>/gm)) {
    const attributes = match[1]
    const type = attributes.match(/\stype=["']([^"']*)["']/)?.[1]
    if (/\ssrc=/.test(attributes) || (type && !['module', 'text/javascript'].includes(type))) {
      continue
    }

    const start = match.index + match[0].length
    const end = source.indexOf('</script>', start)
    if (end === -1) {
      scripts.push({ error: 'never closed' })
      continue
    }

    const body = source.slice(start, end).trim()
    const expression = body.match(/^\{([\s\S]*)\}$/)?.[1]
    try {
      // eslint-disable-next-line no-new-func
      const code = expression === undefined ? body : new Function('getData', 'getConfig', `return (${expression})`)(getData, getConfig)
      scripts.push({ code: dedent(`\n${String(code).replace(/^\n+|\s+$/g, '')}`).trim() })
    } catch (error) {
      scripts.push({ error: error.message })
    }
  }

  return scripts
}

// The page's scripts as one module, kitchen-sink/<section>-<slug>.js, which
// the page loads after src/js/main.js.
export function renderPageScript({ section, slug, scripts }) {
  return `// Generated by scripts/sync-kitchen-sink.mjs from the <script> blocks of site/src/content/docs/${section}/${slug}.mdx. Do not edit by hand.

${scripts.join('\n\n')}
`
}

export const renderSnippets = source => `// Generated by scripts/sync-kitchen-sink.mjs from ${SNIPPETS_SOURCE}. Do not edit by hand.
${source}`

// The names a module imports from `@bootstrap`.
export const bootstrapImports = source => [...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@bootstrap['"]/g)]
  .flatMap(([, names]) => names.split(',').map(name => name.trim().split(/\s+as\s+/)[0]).filter(Boolean))

// The names src/js/snippets-shim.js exports, from its `export const { … }`.
export const shimExports = source => [...source.matchAll(/export const \{([^}]*)\}/g)]
  .flatMap(([, names]) => names.split(',').map(name => name.trim()).filter(Boolean))

// The hooks a script finds its elements by: the ids of `getElementById('x')`,
// and the ids, classes and attributes in the selectors it passes as plain
// strings to `querySelector`, `querySelectorAll`, `closest` and `matches`,
// as `#x`, `.x` and `[x]`. What `:not(…)` excludes doesn't count.
export function scriptHooks(code) {
  const hooks = new Set()
  for (const [, , id] of code.matchAll(/getElementById\(\s*(['"])([^'"]+)\1\s*\)/g)) {
    hooks.add(`#${id}`)
  }

  for (const [, , selector] of code.matchAll(/\.(?:querySelector(?:All)?|closest|matches)\(\s*(['"])((?:(?!\1).)*)\1\s*\)/g)) {
    const kept = selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '').replace(/(["'])(?:(?!\1).)*\1/g, '""')
    for (const [, kind, name] of kept.matchAll(/([#.[])(-?[_a-zA-Z][\w-]*)/g)) {
      hooks.add(kind === '[' ? `[${name}]` : `${kind}${name}`)
    }
  }

  return [...hooks]
}

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Whether an HTML source has an element with that hook (`#x`, `.x` or `[x]`).
export function hasHook(html, hook) {
  const name = escapeRegExp(hook.replace(/^[#.[]|]$/g, ''))
  switch (hook[0]) {
    case '#': {
      return new RegExp(`\\sid="${name}"`).test(html)
    }

    case '.': {
      return new RegExp(`\\sclass="(?:[^"]*\\s)?${name}(?:\\s[^"]*)?"`).test(html)
    }

    default: {
      return new RegExp(`<[^>]*\\s${name}(?=[\\s=>/])`).test(html)
    }
  }
}

// The hooks of `code` that no element of `html` has: what a docs script
// looks for and won't find, so the demo it wires stays inert.
export const missingHooks = (code, html) => scriptHooks(code).filter(hook => !hasHook(html, hook))

export function renderPage({ section, slug, title, description, examples, scripts }, allPages) {
  const seen = new Map()
  const blocks = examples.map(({ heading, className, html }) => {
    const base = slugify(heading) || 'example'
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    const id = count > 1 ? `${base}-${count}` : base
    return {
      id, heading, className, html
    }
  })

  const toc = [...new Map(blocks.map(block => [block.heading, block.id]))]
  const pageLinks = SECTIONS.map(({ dir, label }) => `        <p class="mb-1 fg-3">${label}</p>
        <p class="d-flex flex-wrap gap-2 mb-3">
${allPages.filter(page => page.section === dir).map(page => `          <a href="/kitchen-sink/${page.section}-${page.slug}.html"${page.slug === slug && page.section === section ? ' aria-current="page" class="fw-bold"' : ''}>${escapeHtml(page.title)}</a>`).join('\n')}
        </p>`).join('\n')

  return `<!doctype html>
<!-- Generated by scripts/sync-kitchen-sink.mjs from site/src/content/docs/${section}/${slug}.mdx. Do not edit by hand. -->
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Kitchen sink: ${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="playground-tags" content="${section}">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <script src="/playground-prefs.js"></script>
    <link rel="stylesheet" href="/src/styles/main.scss" data-playground-styles="main">
    <link rel="stylesheet" href="/src/styles/tokens.css" data-playground-styles="tokens">
    <link rel="stylesheet" href="/kitchen-sink/kitchen-sink.css">
    <script type="module" src="/src/js/main.js"></script>
${scripts?.length > 0 ? `    <script type="module" src="${pageScriptUrl({ section, slug })}"></script>\n` : ''}  </head>
  <body>
    <header class="container py-5" data-playground-chrome>
      <p class="mb-2"><a href="/">Playground</a> / Kitchen sink</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="fs-lg fg-2">${escapeHtml(description)}</p>
      <p class="mb-0"><a href="https://github.com/twbs/bootstrap/blob/main/site/src/content/docs/${section}/${slug}.mdx">Docs source</a></p>
    </header>

    <main class="bd-content container pb-5">
      <details class="bd-kitchen-sink-nav mb-5" data-playground-chrome>
        <summary>All kitchen sink pages</summary>
${pageLinks}
      </details>

      <nav class="mb-5" aria-label="On this page" data-playground-chrome>
        <p class="d-flex flex-wrap gap-2 mb-0">
${toc.map(([heading, id]) => `          <a href="#${id}">${escapeHtml(plainText(heading))}</a>`).join('\n')}
        </p>
      </nav>

${blocks.map(({ id, heading, className, html }) => `      <div class="bd-kitchen-sink-section" role="group" aria-labelledby="${id}">
        <h2 class="h5" id="${id}" data-playground-chrome>${escapeHtml(plainText(heading))}</h2>
        <div class="bd-example${className ? ` ${className}` : ''}">
${indent(html, 10)}
        </div>
      </div>`).join('\n\n')}
    </main>
  </body>
</html>
`
}

// One example of a generated page, the reverse of renderPage: `{ title, tags,
// heading, className, html }`, `heading` and `html` as they appear in the page
// (`html` indented for its section), or `{ ids }`, every example id, when `id`
// isn't one of them.
export function readExample(page, id) {
  const section = /<div class="bd-kitchen-sink-section" role="group" aria-labelledby="([^"]+)">\n {8}<h2 class="h5" id="\1" data-playground-chrome>(.*?)<\/h2>\n {8}<div class="bd-example(?: ([^"]*))?">\n([\s\S]*?)\n {8}<\/div>\n {6}<\/div>/g
  const examples = [...page.matchAll(section)]
  const example = examples.find(([, exampleId]) => exampleId === id)
  if (!example) {
    return { ids: examples.map(([, exampleId]) => exampleId) }
  }

  const [, , heading, className = '', html] = example
  return {
    title: page.match(/<title>Kitchen sink: (.*?)<\/title>/)?.[1] ?? '',
    tags: page.match(/<meta name="playground-tags" content="([^"]*)">/)?.[1] ?? '',
    heading,
    className,
    html
  }
}

// Every docs page with at least one example, in the order of the navigation.
// `skipped` lists the examples that couldn't be evaluated, by MDX file.
export function readPages(bootstrapDir) {
  const getData = createGetData(bootstrapDir)
  const pages = []
  const skipped = []
  for (const { dir } of SECTIONS) {
    for (const file of fs.readdirSync(path.join(docsDir(bootstrapDir), dir)).filter(name => name.endsWith('.mdx')).sort()) {
      const source = fs.readFileSync(path.join(docsDir(bootstrapDir), dir, file), 'utf8')
      const { examples, skipped: skippedExamples, scripts } = extractExamples(source, getData)
      const slug = file.replace(/\.mdx$/, '')

      if (skippedExamples.length > 0) {
        skipped.push(`${dir}/${file}: skipped ${skippedExamples.join(', ')}`)
      }

      const tables = countMarkdownTables(source)
      if (tables > 0) {
        skipped.push(`${dir}/${file}: ${tables} markdown ${tables === 1 ? 'table' : 'tables'} in <Table> or <BsTable>, not rendered`)
      }

      if (examples.length === 0) {
        continue
      }

      pages.push({
        section: dir,
        slug,
        title: source.match(/^title:\s*(.+)$/m)?.[1].trim() ?? slug,
        description: plainText(source.match(/^description:\s*(.+)$/m)?.[1].trim() ?? ''),
        examples,
        scripts
      })
    }
  }

  return { pages, skipped }
}

// Resyncs the page of one MDX file (`components/alert.mdx`), for the dev
// server. When the navigation changes too (a page added, removed or renamed),
// every page is rewritten, like `npm run sync-kitchen-sink`. Only files whose
// content changes are written. Returns the files written and removed.
export function syncPage(bootstrapDir, mdx) {
  const [section, name] = mdx.split(/[/\\]/)
  const slug = name.replace(/\.mdx$/, '')
  const { pages, skipped } = readPages(bootstrapDir)
  const page = pages.find(entry => entry.section === section && entry.slug === slug)
  const file = pageFile({ section, slug })
  const previous = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined
  const nav = html => html?.match(/<details class="bd-kitchen-sink-nav[\s\S]*?<\/details>/)?.[0]
  const html = page && renderPage(page, pages)

  const written = []
  const removed = []
  const write = (target, content) => {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) {
      fs.writeFileSync(target, content)
      written.push(target)
    }
  }

  if (html && previous && nav(html) === nav(previous)) {
    write(file, html)
    const script = pageScriptFile(page)
    if (page.scripts.length > 0) {
      write(script, renderPageScript(page))
    } else if (fs.existsSync(script)) {
      fs.rmSync(script)
      removed.push(script)
    }
  } else {
    const result = writePages(pages)
    written.push(...result.written)
    removed.push(...result.removed)
  }

  return { written, removed, skipped: skipped.filter(line => line.startsWith(`${section}/${name}:`)) }
}

// Writes every page and page script, and removes the ones no page has
// anymore. Only files whose content changes are written. Returns the files
// written and removed.
export function writePages(pages) {
  const written = []
  const removed = []
  const files = new Map()
  for (const page of pages) {
    files.set(pageFile(page), renderPage(page, pages))
    if (page.scripts?.length > 0) {
      files.set(pageScriptFile(page), renderPageScript(page))
    }
  }

  // kitchen-sink.css is the only file of the folder that isn't generated.
  for (const existing of fs.readdirSync(outDir).filter(entry => /\.(html|js)$/.test(entry)).map(entry => path.join(outDir, entry))) {
    if (!files.has(existing)) {
      fs.rmSync(existing)
      removed.push(existing)
    }
  }

  for (const [file, content] of files) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content) {
      fs.writeFileSync(file, content)
      written.push(file)
    }
  }

  return { written, removed }
}

// Copies the docs' snippets.js to src/js/generated/snippets.js. Returns
// `{ written, warnings }`: whether the file changed, and what doesn't fit, a
// Bootstrap checkout without the file (the copy stays as it was) or a name
// it imports that src/js/snippets-shim.js doesn't export.
export function writeSnippets(bootstrapDir) {
  const sourceFile = path.join(bootstrapDir, SNIPPETS_SOURCE)
  if (!fs.existsSync(sourceFile)) {
    return { written: false, warnings: [`${SNIPPETS_SOURCE} not found: kept ${path.relative(root, snippetsFile)} as it was`] }
  }

  const source = fs.readFileSync(sourceFile, 'utf8')
  const exported = new Set(shimExports(fs.readFileSync(shimFile, 'utf8')))
  const absent = bootstrapImports(source).filter(name => !exported.has(name))
  const warnings = absent.length > 0 ? [`${SNIPPETS_SOURCE} imports ${absent.join(', ')} from @bootstrap, which ${path.relative(root, shimFile)} doesn't export: add them there`] : []

  const content = renderSnippets(source)
  const written = !fs.existsSync(snippetsFile) || fs.readFileSync(snippetsFile, 'utf8') !== content
  if (written) {
    fs.mkdirSync(path.dirname(snippetsFile), { recursive: true })
    fs.writeFileSync(snippetsFile, content)
  }

  return { written, warnings }
}

// The hooks the docs scripts look for that the generated pages don't have,
// one line per script: snippets.js against every page (it runs on all of
// them), a page script against its own page.
export function reportMissingHooks(pages, snippets) {
  const lines = []
  const rendered = new Map(pages.map(page => [page, renderPage(page, pages)]))
  if (snippets !== undefined) {
    const missing = missingHooks(snippets, [...rendered.values()].join('\n'))
    if (missing.length > 0) {
      lines.push(`${SNIPPETS_SOURCE}: no kitchen sink page has ${missing.join(', ')}`)
    }
  }

  for (const [page, html] of rendered) {
    const missing = missingHooks((page.scripts ?? []).join('\n'), html)
    if (missing.length > 0) {
      lines.push(`${page.section}/${page.slug}.mdx: its <script> looks for ${missing.join(', ')}, which its kitchen sink page doesn't have`)
    }
  }

  return lines
}

// Each generated page's component and tags, as `{ slug, tags }`:
// `components-drawer.html` → `{ slug: 'drawer', tags: ['components'] }`.
export function listKitchenSinkTags() {
  return fs.readdirSync(outDir).filter(file => file.endsWith('.html')).map(file => {
    const page = fs.readFileSync(path.join(outDir, file), 'utf8')
    const slug = SECTIONS.reduce((name, { dir }) => name.replace(new RegExp(`^${dir}-`), ''), path.basename(file, '.html'))
    const tags = page.match(/<meta name="playground-tags" content="([^"]*)">/)?.[1].split(',').map(tag => tag.trim()).filter(Boolean) ?? []
    return { slug, tags, url: `/kitchen-sink/${file}` }
  })
}
