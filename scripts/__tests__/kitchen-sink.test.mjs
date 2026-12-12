import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  bootstrapImports, cleanHtml, countMarkdownTables, extractExamples, hasHook, missingHooks, parseAttributes, readExpression, renderPage,
  renderPageScript, scriptHooks, shimExports, shimFile, snippetsFile, SNIPPETS_SOURCE
} from '../lib/kitchen-sink.mjs'

const fixture = name => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../__fixtures__/mdx', name), 'utf8')
const getData = type => {
  if (type !== 'theme-colors') {
    throw new Error(`getData('${type}') is not supported`)
  }

  return [{ name: 'primary', title: 'Primary' }, { name: 'danger', title: 'Danger' }]
}

describe('readExpression', () => {
  test('stops at the closing brace', () => {
    assert.equal(readExpression('`a` } rest', 0), '`a` ')
  })

  test('keeps braces nested in objects and strings', () => {
    assert.equal(readExpression('{ a: "}" }, \'}\'} tail', 0), '{ a: "}" }, \'}\'')
  })

  test('follows ${…} inside template literals, nested ones too', () => {
    const code = '`x ${y({ z: `}${1}` })} }`'
    assert.equal(readExpression(`${code}} tail`, 0), code)
  })

  test('skips escaped backticks in templates', () => {
    assert.equal(readExpression('`a \\` }`} tail', 0), '`a \\` }`')
  })

  test('throws when the expression never ends', () => {
    assert.throws(() => readExpression('`a`', 0), /Unterminated/)
  })
})

describe('parseAttributes', () => {
  test('reads quoted and expression values', () => {
    assert.deepEqual(parseAttributes('width="200" height={120} class="x y"'), { width: '200', height: '120', class: 'x y' })
  })

  test('turns {false} into false', () => {
    assert.deepEqual(parseAttributes('text={false} title="T"'), { text: false, title: 'T' })
  })

  test('keeps dashes in names and ignores bare attributes', () => {
    assert.deepEqual(parseAttributes('data-x="1" hidden'), { 'data-x': '1' })
  })
})

describe('cleanHtml', () => {
  test('dedents everything after the first line and trims', () => {
    assert.equal(cleanHtml('<div>\n    <p>a</p>\n  </div>\n'), '<div>\n  <p>a</p>\n</div>')
  })

  test('renders <Placeholder /> as an svg with a label', () => {
    const html = cleanHtml('<Placeholder width="200" height="100" text="Hi" />')
    assert.match(html, /^<svg /)
    assert.match(html, /aria-label="Placeholder: Hi"/)
    assert.match(html, /width="200"/)
    assert.match(html, /<text [^>]*>Hi<\/text>/)
  })

  test('hides a Placeholder without title or text from assistive technologies', () => {
    const html = cleanHtml('<Placeholder title={false} text={false} />')
    assert.match(html, /aria-hidden="true"/)
    assert.doesNotMatch(html, /role="img"/)
  })

  test('renders <CloseButton /> with its dismiss and target', () => {
    assert.equal(cleanHtml('<CloseButton dismiss="alert" class="x" />'), '<button type="button" class="btn-close x" data-bs-dismiss="alert" aria-label="Close"></button>')
    assert.match(cleanHtml('<CloseButton />'), /^<button type="button" class="btn-close" aria-label="Close">/)
  })

  test('rewrites docs references and drops config markers', () => {
    assert.equal(cleanHtml('<a href="[[docsref:/x]]">x</a>[[config:y]]'), '<a href="#">x</a>')
    assert.equal(cleanHtml('<img src="/docs/6.0/assets/brand/bootstrap-logo.svg">'), '<img src="/favicon.svg">')
  })
})

describe('countMarkdownTables', () => {
  test('counts <Table> and <BsTable>, not those in code fences', () => {
    const source = '<Table>\n| a |\n</Table>\n\n<BsTable class="x">\n| b |\n</BsTable>\n\n```mdx\n<Table>\n```\n'
    assert.equal(countMarkdownTables(source), 2)
    assert.equal(countMarkdownTables('No tables here'), 0)
  })
})

describe('extractExamples', () => {
  test('reads <ResizableExample> like <Example>, with its class', () => {
    const { examples } = extractExamples('## Grid\n\n<ResizableExample class="p-3" showBreakpoint={false} code={`<div class="grid"></div>`} />\n', getData)
    assert.deepEqual(examples.map(({ heading, className, html }) => [heading, className, html]), [['Grid', 'p-3', '<div class="grid"></div>']])
  })

  test('reads a plain example with its heading', () => {
    const { examples, skipped } = extractExamples(fixture('plain.mdx'), getData)
    assert.deepEqual(skipped, [])
    assert.equal(examples.length, 1)
    assert.equal(examples[0].heading, 'Basic example')
    assert.equal(examples[0].html, '<button type="button" class="btn-solid theme-primary">Primary</button>')
  })

  test('evaluates getData and nested template literals, joins arrays, keeps the tag class', () => {
    const { examples, skipped } = extractExamples(fixture('nested.mdx'), getData)
    assert.deepEqual(skipped, [])
    assert.equal(examples.length, 2)
    assert.equal(examples[0].className, 'd-flex gap-2')
    assert.equal(examples[0].html.split('\n').length, 2)
    assert.match(examples[0].html, /theme-danger">Danger \{braces\}</)
    assert.equal(examples[1].heading, 'Second')
    assert.equal(examples[1].html, '<div class="a-} b-}">nested</div>')
  })

  test('cleans helpers and reports an example that throws, without dropping the others', () => {
    const { examples, skipped } = extractExamples(fixture('helpers.mdx'), getData)
    assert.equal(examples.length, 1)
    assert.match(examples[0].html, /<svg /)
    assert.match(examples[0].html, /btn-close/)
    assert.match(examples[0].html, /href="#"/)
    assert.equal(skipped.length, 1)
    assert.match(skipped[0], /^Broken \(getData\('nope'\) is not supported\)/)
  })

  test('appends a target written outside the example, marked as attached', () => {
    const source = [
      '## Live',
      '',
      '<Example code={`<button type="button" data-bs-toggle="dialog" data-bs-target="#later">Open</button>`} />',
      '',
      '<dialog class="dialog" id="later">',
      '  <p>Hi</p>',
      '</dialog>',
      ''
    ].join('\n')
    const { examples, skipped } = extractExamples(source, getData)
    assert.deepEqual(skipped, [])
    assert.match(examples[0].html, /<\/button>\n\n<dialog data-playground-attached class="dialog" id="later">\n {2}<p>Hi<\/p>\n<\/dialog>$/)
  })

  test('finds nothing in a page without examples', () => {
    assert.deepEqual(extractExamples('# Title\n\nJust prose.\n', getData), { examples: [], skipped: [], scripts: [] })
  })
})

describe('page scripts', () => {
  const { examples, skipped, scripts } = extractExamples(fixture('scripts.mdx'), getData)
  const page = {
    section: 'forms', slug: 'scripts', title: 'Scripts', description: '', examples, scripts
  }

  test('keeps the page\'s own scripts, not code samples, imports maps or remote files', () => {
    assert.deepEqual(skipped, [])
    assert.equal(scripts.length, 2)
    assert.match(scripts[0], /^\(function \(\) \{\n {2}const demoSwitch/)
    assert.doesNotMatch(scripts.join('\n'), /code sample|imports|remote/)
    assert.equal(scripts[1], 'document.getElementById(\'notOnThePage\')')
  })

  test('the page loads them from kitchen-sink/<page>.js, after main.js', () => {
    const html = renderPage(page, [page])
    assert.match(html, /<script type="module" src="\/src\/js\/main\.js"><\/script>\n {4}<script type="module" src="\/kitchen-sink\/forms-scripts\.js"><\/script>\n {2}<\/head>/)
    assert.match(renderPageScript(page), /^\/\/ Generated by scripts\/sync-kitchen-sink\.mjs from the <script> blocks of site\/src\/content\/docs\/forms\/scripts\.mdx\./)
  })

  test('a page without scripts loads none, and its content carries the docs\' .bd-content hook', () => {
    const html = renderPage({ ...page, scripts: [] }, [page])
    assert.doesNotMatch(html, /kitchen-sink\/forms-scripts\.js/)
    assert.match(html, /<main class="bd-content /)
  })

  test('reports the hooks a script looks for that its page doesn\'t have', () => {
    assert.deepEqual(missingHooks(scripts.join('\n'), renderPage(page, [page])), ['#notOnThePage', '.demo-target'])
  })
})

describe('script hooks', () => {
  test('reads ids, classes and attributes, but not what :not() excludes or values', () => {
    const code = `
      document.getElementById('liveToast')
      document.querySelectorAll('.bd-example .toast')
      document.querySelectorAll('.carousel:not([data-bs-autoplay="true"])')
      document.querySelector("[data-bs-toggle='tooltip']")
      event.target.closest('[data-action]')
      document.querySelector(\`#\${id}\`)
    `
    assert.deepEqual(scriptHooks(code), ['#liveToast', '.bd-example', '.toast', '.carousel', '[data-bs-toggle]', '[data-action]'])
  })

  test('finds a hook among other ids, classes and attributes', () => {
    const html = '<div id="a-b" class="x bd-example y" data-bs-toggle="tooltip"><input hidden></div>'
    assert.ok(hasHook(html, '#a-b'))
    assert.ok(!hasHook(html, '#a'))
    assert.ok(hasHook(html, '.bd-example'))
    assert.ok(!hasHook(html, '.bd'))
    assert.ok(hasHook(html, '[data-bs-toggle]'))
    assert.ok(hasHook(html, '[hidden]'))
    assert.ok(!hasHook(html, '[data-bs]'))
  })
})

describe('snippets.js', () => {
  const generated = fs.readFileSync(snippetsFile, 'utf8')

  test('is the generated copy of the docs\' file', () => {
    assert.equal(generated.split('\n')[0], `// Generated by scripts/sync-kitchen-sink.mjs from ${SNIPPETS_SOURCE}. Do not edit by hand.`)
  })

  test('src/js/snippets-shim.js exports every name it imports from @bootstrap', () => {
    const imported = bootstrapImports(generated)
    assert.ok(imported.length > 0)
    const exported = new Set(shimExports(fs.readFileSync(shimFile, 'utf8')))
    assert.deepEqual(imported.filter(name => !exported.has(name)), [])
  })

  test('reads the names of an import, renamed ones too', () => {
    assert.deepEqual(bootstrapImports('import {\n  Tooltip,\n  Toast as T\n} from \'@bootstrap\''), ['Tooltip', 'Toast'])
  })
})
