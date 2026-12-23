// compose-config runs as the CLI it is, on the real configs, against a temp
// copy of configs/. Two tests compile what it writes with the installed Bootstrap.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  after, before, describe, test
} from 'node:test'
import { makeTree, repoRoot, runScript } from '../__fixtures__/tree.mjs'
import { compileConfig, processCss } from '../lib/compile.mjs'
import { maskSass, parseMain } from '../lib/compose-config.mjs'

let tree
const read = file => fs.readFileSync(path.join(tree, file), 'utf8')
const write = (file, content) => {
  fs.mkdirSync(path.dirname(path.join(tree, file)), { recursive: true })
  fs.writeFileSync(path.join(tree, file), content)
}

const compose = (...args) => runScript(tree, 'compose-config.mjs', args)
const compile = async name => {
  const { css } = await compileConfig(path.join(tree, `configs/${name}/main.scss`), { bootstrapDir: path.join(repoRoot, 'node_modules/bootstrap') })
  return css
}

const refuses = (args, message) => {
  const configsBefore = fs.readdirSync(path.join(tree, 'configs'))
  const { status, stderr } = compose(...args)
  assert.equal(status, 1)
  assert.match(stderr, message)
  assert.deepEqual(fs.readdirSync(path.join(tree, 'configs')), configsBefore)
}

before(() => {
  tree = makeTree()
  fs.cpSync(path.join(repoRoot, 'configs'), path.join(tree, 'configs'), { recursive: true })
})

after(() => fs.rmSync(tree, { recursive: true, force: true }))

describe('parsing main.scss', () => {
  test('maskSass blanks comments, strings and URLs, and keeps every index', () => {
    const source = 'a: "x, (", // no, (\nb: url(https://x.y/a,b), /* ) */ c'
    const mask = maskSass(source)
    assert.equal(mask.length, source.length)
    assert.equal(mask.match(/,/g).length, 2)
    assert.equal(mask.match(/\(/g).length, 1)
    assert.equal(mask.indexOf('c'), source.lastIndexOf('c'))
  })

  test('parseMain reads the prefix, the variables and the options', () => {
    const main = parseMain([
      '// $ignored: 1;',
      '/*! playground-prefix: "" */',
      '$my_base: "a;b"; // a comment',
      '@use "bootstrap/scss/bootstrap" with (',
      '  $radius: 0, // about $radius',
      '  // about $map',
      '  $map: (a: rgb(0 0 0 / 50%), "b,c": (d: 1)) // no comma after this',
      ');',
      '@use "custom";'
    ].join('\n'))
    assert.equal(main.prefix, '')
    assert.equal(main.custom, true)
    assert.deepEqual(main.variables, [{ key: '$my-base', value: '"a;b"' }])
    assert.deepEqual(main.options, [
      { key: '$radius', value: '0', comment: '' },
      { key: '$map', value: '(a: rgb(0 0 0 / 50%), "b,c": (d: 1))', comment: '// about $map' }
    ])
  })
})

describe('compose-config', () => {
  test('combines the options, tokens.css and README of two configs', () => {
    const { status, stdout, stderr } = compose('square', 'compact', '--as', 'square-compact')
    assert.equal(status, 0, stderr)
    assert.match(stdout, /No overrides/)

    const main = read('configs/square-compact/main.scss')
    assert.match(main, /\$radius: 0,/)
    assert.match(main, /\$spacer: \.75rem,/)
    assert.doesNotMatch(main, /sass:map/)
    assert.match(main, /@use "custom";\n$/)
    // compact's tokens.css and both _custom.scss are copies of the template.
    assert.equal(read('configs/square-compact/_custom.scss'), read('configs/default/_custom.scss'))
    const tokens = read('configs/square-compact/tokens.css')
    assert.match(tokens, /^\/\* from square \*\/\n\n:root {[^}]*--radius-pill: 0;\n}\n$/)

    const readme = read('configs/square-compact/README.md')
    assert.match(readme, /^`square` and `compact` combined, .*: `square` sets `\$radius` and `tokens\.css`; `compact` sets `\$spacer` and `\$root-tokens`\.$/m)
    assert.match(readme, /^Category: combos$/m)
    assert.match(readme, /^Composed from: square, compact$/m)
    assert.match(readme, /issues\/176/)
    assert.doesNotMatch(readme, /__[A-Z]+__|None known|^- $/m)
    assert.match(read('configs/README.md'), /### Combinations[\s\S]*\[`square-compact`]/)
  })

  test('deep-merges shared maps, prints what is replaced, and compiles to the last values', async () => {
    const { stdout } = compose('compact', 'spacious', '--as', 'merged')
    assert.match(stdout, /^ {2}\$spacer: \.75rem \(compact\) → 1\.5rem \(spacious\)$/m)
    assert.match(stdout, /^ {2}\$root-tokens › --body-font-size: \.875rem \(compact\) → 1\.125rem \(spacious\)$/m)
    assert.equal(stdout.match(/\$root-tokens ›/g).length, 16)

    const css = await compile('merged')
    assert.match(css, /--bs-body-font-size: 1\.125rem/)
    assert.match(css, /--bs-btn-input-min-height: 3rem/)
    // Only compact sets it.
    assert.match(css, /--bs-btn-input-sm-font-size: var\(--bs-font-size-xs\)/)
  })

  test('says which maps are merged when they share no key', () => {
    const { stdout } = compose('compact', 'high-contrast', '--as', 'union')
    assert.match(stdout, /map\.deep-merge\(\): \$root-tokens \(compact, high-contrast\)/)
    assert.match(stdout, /No overrides/)
    assert.match(read('configs/union/main.scss'), /--body-font-size[\s\S]*--focus-ring-width/)
  })

  test('follows null and nested maps through three configs', () => {
    const { stdout } = compose('brand', 'high-contrast', 'shadcn', '--as', 'three')
    assert.match(stdout, /\$theme-colors › info: null \(brand\) → \(…\) \(high-contrast\)$/m)
    assert.match(stdout, /\$theme-colors › primary › bg: var\(--blue-700\) \(high-contrast\) → .*\(shadcn\)$/m)
    assert.match(read('configs/three/main.scss'), /map\.deep-merge\(\n {4}map\.deep-merge\(\n {6}\/\/ brand/)
  })

  test('the same value twice is not an override', () => {
    const { stdout } = compose('no-gradients', 'shadcn', '--as', 'same')
    assert.match(stdout, /No overrides/)
    assert.equal(read('configs/same/main.scss').match(/\$enable-gradients/g).length, 1)
  })

  test('hoists the @use rules of _custom.scss, once each', () => {
    write('configs/uses/main.scss', '@use "bootstrap/scss/bootstrap";\n@use "custom";\n')
    write('configs/uses/_custom.scss', '@use "sass:map";\n@use "bootstrap/scss/mixins" as *;\n\n.a { color: red; }\n')
    assert.equal(compose('color-mode-data', 'uses', '--as', 'hoisted').status, 0)
    const custom = read('configs/hoisted/_custom.scss')
    assert.match(custom, /^@use "bootstrap\/scss\/mixins" as \*;\n@use "sass:map";\n\n\/\* from color-mode-data \*\//)
    assert.equal(custom.match(/@use/g).length, 2)
    assert.match(custom, /\/\* from uses \*\/\n\n\.a { color: red; }\n$/)
  })

  test('ignores a _custom.scss that main.scss does not load', () => {
    write('configs/unused/main.scss', '@use "bootstrap/scss/bootstrap";\n')
    write('configs/unused/_custom.scss', '.unused { color: red; }\n')
    compose('unused', 'square', '--as', 'without-unused')
    assert.doesNotMatch(read('configs/without-unused/_custom.scss'), /unused/)
  })

  test('keeps the prefix marker in both files, and tokens written --bs-* follow it', async () => {
    assert.equal(compose('prefix-x', 'square', 'color-modes-custom', '--as', 'x-square').status, 0)
    for (const file of ['main.scss', 'tokens.css']) {
      assert.equal(read(`configs/x-square/${file}`).match(/\/\*! playground-prefix: "x-" \*\//g).length, 1, file)
    }

    const css = await compile('x-square')
    assert.match(css, /--x-radius-5: 0/)
    assert.doesNotMatch(css, /--bs-/)
    const tokens = processCss(read('configs/x-square/tokens.css')).css.replace(/\/\*[\s\S]*?\*\//g, '')
    assert.match(tokens, /--x-radius-pill: 0/)
    assert.match(tokens, /--x-bg-body: var\(--x-blue-500\)/)
    assert.doesNotMatch(tokens, /--(x-)?bs-/)
  })

  test('refuses a config that does more than configure Bootstrap', () => {
    for (const name of ['mixins', 'utilities-custom']) {
      refuses([name, 'square', '--as', 'refused'], new RegExp(`\`${name}\`: its main.scss has \`@use "sass:map"\`, which can't be merged`))
    }

    for (const name of ['partial', 'grid-only', 'reboot-only', 'utilities-only']) {
      refuses(['square', name, '--as', 'refused'], new RegExp(`\`${name}\`: its main.scss loads .*, not \`bootstrap/scss/bootstrap\``))
    }
  })

  test('refuses configs that contradict each other', () => {
    refuses(['prefix-none', 'prefix-x', '--as', 'refused'], /different prefixes: "" and "x-"/)
    write('configs/other-scale/main.scss', '$scale: 2;\n@use "bootstrap/scss/bootstrap" with ($radius: 1rem * $scale);\n')
    refuses(['root-62-5', 'other-scale', '--as', 'refused'], /`\$scale` with different values: 1\.6 \(root-62-5\), 2 \(other-scale\)/)
  })

  test('refuses bad arguments', () => {
    refuses(['square', 'compact'], /^Usage/)
    refuses(['square', 'compact', '--as'], /^Usage/)
    refuses(['square', 'compact', '--nope', '--as', 'refused'], /^Usage/)
    refuses(['square', 'compact', '--as', 'Bad_Name'], /Invalid name/)
    refuses(['square', 'compact', '--as', 'default'], /stays pristine/)
    refuses(['square', 'compact', '--as', 'square', '--force'], /one of the configs to combine/)
    refuses(['square', '--as', 'refused'], /at least two/)
    refuses(['square', 'square', '--as', 'refused'], /at least two/)
    refuses(['square', 'nope', '../configs/pill', '--as', 'refused'], /Unknown config `nope` and `\.\.\/configs\/pill`/)
  })

  test('replaces an existing config only with --force', () => {
    compose('square', 'compact', '--as', 'again')
    refuses(['pill', 'compact', '--as', 'again'], /already exists/)
    assert.match(read('configs/again/main.scss'), /\$radius: 0/)
    assert.equal(compose('pill', 'compact', '--as', 'again', '--force').status, 0)
    assert.match(read('configs/again/main.scss'), /\$radius: 2rem/)
    assert.match(read('configs/again/README.md'), /^Composed from: pill, compact$/m)
  })
})
