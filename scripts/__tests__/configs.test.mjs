import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  after, describe, test
} from 'node:test'
import { makeTree } from '../__fixtures__/tree.mjs'

// configs.mjs reads PLAYGROUND_ROOT when it loads, so point it at a temp tree first.
const tree = makeTree()
process.env.PLAYGROUND_ROOT = tree
const configs = await import('../lib/configs.mjs')

const write = (file, content) => {
  fs.mkdirSync(path.dirname(path.join(tree, file)), { recursive: true })
  fs.writeFileSync(path.join(tree, file), content)
}

after(() => fs.rmSync(tree, { recursive: true, force: true }))

describe('listConfigs', () => {
  test('lists configs with a main.scss, default first', () => {
    write('configs/alpha/main.scss', '@use "bootstrap/scss/bootstrap";\n')
    write('configs/alpha/README.md', '# alpha\n\nAlpha description\nspans lines.\n\nCategory: shape\n')
    write('configs/not-a-config/README.md', 'no main.scss here\n')
    const list = configs.listConfigs()
    assert.deepEqual(list.map(config => config.name), ['default', 'alpha'])
    assert.equal(list[1].description, 'Alpha description spans lines.')
    assert.equal(list[1].category, 'shape')
  })
})

describe('visualConfigs', () => {
  test('defaults to the working copy and keeps compositions as written', () => {
    assert.deepEqual(configs.visualConfigs({}), ['working'])
    assert.deepEqual(configs.visualConfigs({ VISUAL_CONFIGS: 'working, square+dark-first' }), ['working', 'square+dark-first'])
  })

  test('adds every pair of the tokens-only configs but default with VISUAL_COMBOS=pairwise', () => {
    for (const name of ['pair-c', 'pair-a', 'pair-b']) {
      fs.cpSync(path.join(tree, 'configs/default'), path.join(tree, 'configs', name), { recursive: true })
    }

    const main = fs.readFileSync(path.join(tree, 'configs/default/main.scss'), 'utf8')
    write('configs/pair-sass/main.scss', `${main}$radius: 0;\n`)
    assert.deepEqual(configs.visualConfigs({ VISUAL_COMBOS: 'pairwise' }), ['working', 'pair-a+pair-b', 'pair-a+pair-c', 'pair-b+pair-c'])
    for (const name of ['pair-a', 'pair-b', 'pair-c', 'pair-sass']) {
      fs.rmSync(path.join(tree, 'configs', name), { recursive: true })
    }
  })

  test('refuses another VISUAL_COMBOS value', () => {
    assert.throws(() => configs.visualConfigs({ VISUAL_COMBOS: 'triples' }), /VISUAL_COMBOS/)
  })
})

describe('categories', () => {
  const readme = content => {
    write('configs/cat/README.md', content)
    return path.join(tree, 'configs/cat')
  }

  test('readCategory reads the Category line', () => {
    assert.equal(configs.readCategory(readme('# cat\n\nText\n\nCategory: color\n')), 'color')
  })

  test('readComposedFrom reads the names, and the line is not the description', () => {
    const dir = readme('# cat\n\nComposed from: a, b\n\nText\n')
    assert.deepEqual(configs.readComposedFrom(dir), ['a', 'b'])
    assert.equal(configs.readDescription(dir), 'Text')
    assert.deepEqual(configs.readComposedFrom(readme('# cat\n\nText\n')), [])
  })

  test('readCategory falls back to other for no line or an unknown id', () => {
    assert.equal(configs.readCategory(readme('# cat\n\nText\n')), 'other')
    assert.equal(configs.readCategory(readme('Text\n\nCategory: nope\n')), 'other')
    assert.equal(configs.readCategoryLine(readme('Text\n\nCategory: nope\n')), 'nope')
  })

  test('writeCategory replaces the line in place', () => {
    const dir = readme('# cat\n\nText\n\nCategory: color\n\n## More\n')
    configs.writeCategory(path.join(dir, 'README.md'), 'shape')
    assert.equal(fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), '# cat\n\nText\n\nCategory: shape\n\n## More\n')
  })

  test('writeCategory adds the line after the description, leaving the rest alone', () => {
    const dir = readme('# cat\n\nText\n\n## More\n')
    configs.writeCategory(path.join(dir, 'README.md'), 'layout')
    assert.equal(fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), '# cat\n\nText\n\nCategory: layout\n\n## More\n')
  })
})

describe('readColorModes', () => {
  test('finds custom modes in selectors and color-mode() calls, not light and dark, not comments', () => {
    write('configs/modes/main.scss', '@use "bootstrap/scss/bootstrap";\n// [data-bs-theme="ignored"]\n')
    write('configs/modes/tokens.css', '/* [data-bs-theme="hidden"] */\n[data-bs-theme="sepia"] { }\n[data-bs-theme="dark"] { }\n')
    write('configs/modes/_custom.scss', '@include color-mode(ocean) { }\n@include color-mode("light") { }\n')
    assert.deepEqual(configs.readColorModes(path.join(tree, 'configs/modes')).sort(), ['ocean', 'sepia'])
  })
})

describe('readPartials', () => {
  test('is null when the config loads all of Bootstrap', () => {
    assert.equal(configs.readPartials(path.join(tree, 'configs/alpha')), null)
  })

  test('lists the partials a config loads', () => {
    write('configs/partial-x/main.scss', '@use "bootstrap/scss/root";\n@use "bootstrap/scss/utilities/api";\n// @use "bootstrap/scss/forms";\n')
    assert.deepEqual(configs.readPartials(path.join(tree, 'configs/partial-x')), ['root', 'utilities/api'])
  })
})

describe('isTokensOnly', () => {
  test('is true when only tokens.css differs from the default', () => {
    const main = fs.readFileSync(path.join(tree, 'configs/default/main.scss'), 'utf8')
    write('configs/tokens-x/main.scss', `// a different comment\n${main}`)
    fs.cpSync(path.join(tree, 'configs/default/_custom.scss'), path.join(tree, 'configs/tokens-x/_custom.scss'))
    write('configs/tokens-x/tokens.css', ':root { --bs-x: 1; }\n')
    assert.equal(configs.isTokensOnly(path.join(tree, 'configs/tokens-x')), true)
  })

  test('is false when main.scss differs', () => {
    assert.equal(configs.isTokensOnly(path.join(tree, 'configs/alpha')), false)
  })
})

describe('copyStyles', () => {
  test('copies the style files that exist and transforms them', () => {
    write('from/main.scss', 'a')
    write('from/tokens.css', 'b')
    write('from/other.txt', 'c')
    configs.copyStyles(path.join(tree, 'from'), path.join(tree, 'to'), (content, file) => `${file}:${content}`)
    assert.deepEqual(fs.readdirSync(path.join(tree, 'to')).sort(), ['main.scss', 'tokens.css'])
    assert.equal(fs.readFileSync(path.join(tree, 'to/main.scss'), 'utf8'), 'main.scss:a')
  })
})

describe('updateConfigsReadme', () => {
  test('writes the table, then reports no change, and --check does not write', () => {
    assert.equal(configs.updateConfigsReadme(), true)
    const written = fs.readFileSync(path.join(tree, 'configs/README.md'), 'utf8')
    assert.match(written, /\| \[`alpha`\]\(alpha\/\) \| Alpha description spans lines\. \| – \| No \|/)
    assert.equal(configs.updateConfigsReadme({ check: true }), false)

    write('configs/zeta/main.scss', '@use "bootstrap/scss/bootstrap";\n')
    assert.equal(configs.updateConfigsReadme({ check: true }), true)
    assert.equal(fs.readFileSync(path.join(tree, 'configs/README.md'), 'utf8'), written)
  })
})

describe('saveConfig', () => {
  test('copies another config and appends the token edits to its tokens.css', () => {
    write('configs/base/main.scss', '@use "bootstrap/scss/bootstrap" with ($enable-shadows: false);\n')
    write('configs/base/tokens.css', ':root { --radius-5: 1rem; }\n')
    const result = configs.saveConfig({
      name: 'edited', from: 'base', tokensCss: ':root {\n  --radius-5: 0;\n}\n', category: 'shape'
    })
    assert.equal(result.isNew, true)
    assert.match(fs.readFileSync(path.join(tree, 'configs/edited/main.scss'), 'utf8'), /enable-shadows: false/)
    assert.equal(fs.readFileSync(path.join(tree, 'configs/edited/tokens.css'), 'utf8'), ':root { --radius-5: 1rem; }\n\n:root {\n  --radius-5: 0;\n}\n')
    assert.equal(configs.readCategory(path.join(tree, 'configs/edited')), 'shape')
    assert.match(fs.readFileSync(path.join(tree, 'configs/README.md'), 'utf8'), /\[`edited`\]/)
  })

  test('appends the tokens.css of each layer of a composition before the edits', () => {
    write('configs/base/main.scss', '@use "bootstrap/scss/bootstrap";\n')
    write('configs/base/tokens.css', ':root { --radius-5: 1rem; }\n')
    write('configs/layer/tokens.css', ':root { --bg-body: black; }\n')
    configs.saveConfig({
      name: 'composed', from: 'base', layers: ['layer'], tokensCss: ':root {\n  --radius-5: 0;\n}\n', force: true
    })
    assert.equal(fs.readFileSync(path.join(tree, 'configs/composed/tokens.css'), 'utf8'), ':root { --radius-5: 1rem; }\n\n:root { --bg-body: black; }\n\n:root {\n  --radius-5: 0;\n}\n')
    assert.throws(() => configs.saveConfig({ name: 'y', from: 'base', layers: ['../src'] }), /Unknown config `..\/src` to layer/)
    assert.throws(() => configs.saveConfig({ name: 'y', from: 'base', layers: ['missing'] }), /Unknown config `missing` to layer/)
  })

  test('refuses a bad name, default, an unknown category or base, and an existing config without force', () => {
    assert.throws(() => configs.saveConfig({ name: 'Bad_Name' }), /Invalid name/)
    assert.throws(() => configs.saveConfig({ name: '../x' }), /Invalid name/)
    assert.throws(() => configs.saveConfig({ name: 'default' }), /stays pristine/)
    assert.throws(() => configs.saveConfig({ name: 'x', category: 'nope' }), /Unknown category/)
    assert.throws(() => configs.saveConfig({ name: 'x', from: '../src' }), /Unknown config/)
    assert.throws(() => configs.saveConfig({ name: 'x', from: 'missing' }), /Unknown config/)
    configs.saveConfig({ name: 'twice' })
    assert.throws(() => configs.saveConfig({ name: 'twice' }), /already exists/)
    assert.equal(configs.saveConfig({ name: 'twice', force: true, description: 'Second' }).isNew, false)
    assert.equal(configs.readDescription(path.join(tree, 'configs/twice')), 'Second')
  })
})

describe('refuseSaveRequest', () => {
  const ok = {
    method: 'POST', contentType: 'application/json', origin: 'http://localhost:5173', host: 'localhost:5173'
  }

  test('accepts a JSON POST from the server\'s own origin', () => {
    assert.equal(configs.refuseSaveRequest(ok), '')
    assert.equal(configs.refuseSaveRequest({ ...ok, contentType: 'application/json; charset=utf-8' }), '')
  })

  test('refuses another method, a form body and another or no origin', () => {
    assert.match(configs.refuseSaveRequest({ ...ok, method: 'GET' }), /POST/)
    assert.match(configs.refuseSaveRequest({ ...ok, contentType: 'text/plain' }), /application\/json/)
    assert.match(configs.refuseSaveRequest({ ...ok, origin: 'http://localhost:3000' }), /own pages/)
    assert.match(configs.refuseSaveRequest({ ...ok, origin: 'null' }), /own pages/)
    assert.match(configs.refuseSaveRequest({ ...ok, origin: '' }), /own pages/)
  })
})
