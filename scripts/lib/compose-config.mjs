// Writes a combination of configs as one config: the style files and the
// README.md behind `npm run compose-config` (scripts/compose-config.mjs).
//
// Sass does the deep merge. `with (…)` takes expressions, so a map that
// several configs set becomes `map.deep-merge(<a's map>, <b's map>)`, and all
// this module parses is each main.scss's statements, its `$key: value` pairs
// and, to report what overrides what, the keys of its map literals.
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { readPrefix } from '../../postcss.config.js'
import {
  configDir, NAME_PATTERN, readSection, root, sameAsDefault, updateConfigsReadme
} from './configs.mjs'

const BOOTSTRAP = 'bootstrap/scss/bootstrap'

// The source with comments blanked, and strings and unquoted URLs filled with
// `_`. Same length, so an index in the mask is an index in the source, and a
// comma, a colon or a bracket in the mask is always Sass syntax.
export function maskSass(source) {
  const blank = text => text.replace(/[^\n]/g, ' ')
  return source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\burl\(\s*[^\s"')][^)]*\)/g, match => {
    if (match.startsWith('/')) {
      return blank(match)
    }

    return match.startsWith('url') ? `url(${'_'.repeat(match.length - 5)})` : '_'.repeat(match.length)
  })
}

// A piece of a source: `[start, end)` without the space and comments around it,
// and `from`, where the previous piece stopped.
function piece({ source, mask }, from, to) {
  const text = mask.slice(from, to)
  const start = from + (text.length - text.trimStart().length)
  const end = Math.max(start, from + text.trimEnd().length)
  return {
    from, start, end, code: mask.slice(start, end), text: source.slice(start, end)
  }
}

// The non-empty pieces of `[from, to)` between separators outside any bracket.
function split(sass, separator, from = 0, to = sass.mask.length) {
  const pieces = []
  let depth = 0
  let start = from
  for (let index = from; index < to; index++) {
    const char = sass.mask[index]
    if ('([{'.includes(char)) {
      depth++
    } else if (')]}'.includes(char)) {
      depth--
    } else if (char === separator && depth === 0) {
      pieces.push(piece(sass, start, index))
      start = index + 1
    }
  }

  pieces.push(piece(sass, start, to))
  return pieces.filter(({ start, end }) => end > start)
}

const parseSass = source => ({ source, mask: maskSass(source) })

// `key: value`, for a declaration, a `with (…)` argument or a map entry, or
// null when there's no colon outside brackets.
function parsePair(sass, { from, start, end }) {
  const [key, ...rest] = split(sass, ':', start, end)
  if (rest.length === 0) {
    return null
  }

  return {
    key: key.text,
    value: sass.source.slice(rest[0].start, end),
    // Comments on the lines above. One on the line of the previous comma is about the previous pair.
    comment: sass.source.slice(from, start).split('\n').slice(1).join('\n').trim()
  }
}

// The entries of a map literal, or null for anything else. `()` is an empty map.
function parseMap(value) {
  const sass = parseSass(value)
  if (!sass.mask.startsWith('(') || !sass.mask.endsWith(')')) {
    return null
  }

  let depth = 0
  const close = [...sass.mask].findIndex(char => {
    depth += char === '(' ? 1 : (char === ')' ? -1 : 0)
    return depth === 0
  })
  if (close !== sass.mask.length - 1) {
    return null
  }

  const entries = split(sass, ',', 1, close).map(entry => parsePair(sass, entry))
  return entries.includes(null) ? null : entries
}

// Sass reads `$a_b` as `$a-b`.
const variableName = key => key.replaceAll('_', '-')

// What compose-config needs from a main.scss: its custom property prefix, the
// variables declared before Bootstrap, and the `with (…)` pairs. Throws with
// the reason when the file does anything else, since that can't be merged.
export function parseMain(source) {
  const sass = parseSass(source)
  const result = {
    prefix: readPrefix(source), variables: [], options: [], custom: false
  }
  const statements = split(sass, ';').map(({ start, end, text }) => {
    const [, module, rest = ''] = text.match(/^@use\s+["']([^"']+)["']([\s\S]*)$/) ?? []
    return {
      start, end, text, module, rest: rest.trim()
    }
  })
  const loaded = statements.flatMap(({ module }) => (module?.startsWith('bootstrap/') ? [module] : []))
  if (!loaded.includes(BOOTSTRAP)) {
    throw new Error(`loads ${loaded.map(module => `\`${module}\``).join(', ') || 'nothing from Bootstrap'}, not \`${BOOTSTRAP}\``)
  }

  let bootstrap = false
  for (const statement of statements) {
    const { module, rest } = statement
    const pair = !bootstrap && statement.text.startsWith('$') && parsePair(sass, { ...statement, from: statement.start })

    if (pair) {
      result.variables.push({ key: variableName(pair.key), value: pair.value })
    } else if (module === BOOTSTRAP && !bootstrap && (!rest || /^with\s*\(/.test(rest))) {
      bootstrap = true
      const options = rest ? parseMap(source.slice(sass.mask.indexOf('(', statement.start), statement.end)) : []
      if (!options) {
        throw new Error('has a `with (…)` that isn\'t a list of `$key: value` pairs')
      }

      result.options = options.map(option => ({ ...option, key: variableName(option.key) }))
    } else if (module === 'custom' && !rest && bootstrap) {
      result.custom = true
    } else {
      throw new Error(`has \`${statement.text.split('\n', 1)[0]}\`, which can't be merged: only variables, one \`@use "${BOOTSTRAP}"\`, then \`@use "custom"\` can`)
    }
  }

  return result
}

// A value on one line, without its comments, to compare and to print.
function flatten(value) {
  const { source, mask } = parseSass(value)
  // A string is `_` in the mask, so only comments are blank there and not in the source.
  return [...source].map((char, index) => (mask[index] === ' ' ? ' ' : char)).join('').replace(/\s+/g, ' ').trim()
}

// The entries (`{ config, value }`, in order) that make the final value: the
// last one, with the maps right before it when it's a map too. That's what
// `map.deep-merge()` does at every level.
function lastMaps(entries) {
  const index = entries.findLastIndex(({ value }) => !parseMap(value))
  return index === entries.length - 1 ? entries.slice(-1) : entries.slice(index + 1)
}

// Groups `{ key, config, … }` by key, in order of first appearance.
function groupByKey(entries, normalize = key => key) {
  const groups = new Map()
  for (const entry of entries) {
    const key = normalize(entry.key)
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }

  return groups
}

// The values that a later config replaces, one line each, down to the entries
// of merged maps: `$root-tokens › --body-font-size: .875rem (a) → 1.125rem (b)`.
// The last value is the one kept. The same value twice isn't an override.
function findOverrides(label, entries) {
  const merged = lastMaps(entries)
  const lines = []
  // A map only shows here next to another kind of value: it replaces it, or is replaced.
  const chain = entries.slice(0, entries.length - merged.length + 1)
  const values = chain.map(({ value }) => flatten(value))
  if (new Set(values).size > 1) {
    lines.push(`${label}: ${chain.map(({ config, value }, index) => `${parseMap(value) ? '(…)' : values[index]} (${config})`).join(' → ')}`)
  }

  if (merged.length > 1) {
    const inner = merged.flatMap(({ config, value }) => parseMap(value).map(entry => ({ ...entry, config })))
    // Sass doesn't tell `"primary"` from `primary`.
    for (const [key, group] of groupByKey(inner, key => key.replace(/^(["'])(.*)\1$/, '$2'))) {
      lines.push(...findOverrides(`${label} › ${key}`, group))
    }
  }

  return lines
}

const indent = text => text.replace(/^(?=[^\n])/gm, '  ')

// `map.deep-merge()` takes two maps, so a third one nests the call.
const deepMerge = entries => entries
  // The lines after the first have the two spaces of the `with (…)` they come from.
  .map(({ config, value }) => `// ${config}\n${value.replace(/\n {2}/g, '\n')}`)
  .reduce((merged, value) => `map.deep-merge(\n${indent(merged)},\n${indent(value)}\n)`)

function composeMain(sources, prefix) {
  const names = sources.map(({ name }) => name)
  const variables = new Map(sources.flatMap(({ main }) => main.variables.map(({ key, value }) => [key, value])))
  const options = groupByKey(sources.flatMap(({ name, main }) => main.options.map(option => ({ ...option, config: name }))))
  const overrides = []
  const merged = []

  const pairs = [...options].map(([key, entries]) => {
    overrides.push(...findOverrides(key, entries))
    const kept = lastMaps(entries)
    const [{ value, comment }] = kept.slice(-1)
    if (kept.length === 1 || new Set(kept.map(entry => flatten(entry.value))).size === 1) {
      return `${comment ? `${comment}\n  ` : ''}${key}: ${value},`
    }

    merged.push(`${key} (${kept.map(({ config }) => config).join(', ')})`)
    return `${key}: ${indent(deepMerge(kept)).trimStart()},`
  })

  // One-line options stay together, the others get a blank line around them.
  const body = pairs.reduce((text, pair, index) => {
    const separator = index === 0 ? '' : ([pair, pairs[index - 1]].some(lines => lines.includes('\n')) ? '\n\n' : '\n')
    return `${text}${separator}  ${pair}`
  }, '')

  const content = [
    `// ${names.join(' + ')}, written by \`npm run compose-config\`. A later config wins over an earlier one.`,
    prefix !== undefined && `/*! playground-prefix: "${prefix}" */`,
    merged.length > 0 && '@use "sass:map";',
    [...variables].map(([key, value]) => `${key}: ${value};`).join('\n'),
    body ? `@use "${BOOTSTRAP}" with (\n${body}\n);` : `@use "${BOOTSTRAP}";`,
    '@use "custom";'
  ].filter(Boolean).join('\n\n')

  return { content: `${content}\n`, overrides, merged }
}

const fromComment = name => `/* from ${name} */`

// The `@use` rules of every config first, once each, then their other rules.
function composeCustom(sources, template) {
  const uses = new Set()
  const parts = sources.filter(({ custom }) => custom).map(({ name, custom }) => {
    let rules = ''
    let rest = 0
    for (const { start, end, text } of split(parseSass(custom), ';')) {
      if (text.startsWith('@use')) {
        uses.add(`${text};`)
        rules += custom.slice(rest, start)
        rest = custom.indexOf(';', end) + 1
      }
    }

    rules += custom.slice(rest)
    return `${fromComment(name)}\n\n${rules.replace(/\n{3,}/g, '\n\n').trim()}`
  })

  return parts.length > 0 ? `${[[...uses].join('\n'), ...parts].filter(Boolean).join('\n\n')}\n` : template
}

// A tokens.css without what the template brought: its comments, the rules they
// leave empty, and the prefix marker, which goes on top of the composed file.
function trimTokens(css, template) {
  const file = postcss.parse(css)
  const comments = new Set()
  postcss.parse(template).walkComments(({ text }) => {
    comments.add(text)
  })
  file.walkComments(comment => {
    if (comments.has(comment.text) || readPrefix(comment.toString()) !== undefined) {
      comment.remove()
    }
  })
  const dropEmpty = parent => {
    for (const node of [...parent.nodes]) {
      if (node.nodes) {
        dropEmpty(node)
        if (node.nodes.length === 0) {
          node.remove()
        }
      }
    }
  }

  dropEmpty(file)
  return file.toString().trim()
}

function composeTokens(sources, prefix, template) {
  const marker = prefix === undefined ? [] : [`/*! playground-prefix: "${prefix}" */`]
  const parts = sources.filter(({ tokens }) => tokens).map(({ name, tokens }) => `${fromComment(name)}\n\n${trimTokens(tokens, template)}`)
  return `${[...marker, ...(parts.length > 0 ? parts : [template.trim()])].join('\n\n')}\n`
}

const code = text => `\`${text}\``
const listFormat = new Intl.ListFormat('en')

// What one config brings, for the README's first paragraph: `$radius` and `tokens.css`.
function describeSource({ main, custom, tokens }) {
  const keys = main.options.map(({ key }) => key)
  const shown = keys.length > 5 ? keys.slice(0, 4) : keys
  return listFormat.format([
    ...(main.prefix === undefined ? [] : [main.prefix ? `the ${code(main.prefix)} prefix` : 'no prefix']),
    ...shown.map(key => code(key)),
    ...(shown.length < keys.length ? [`${keys.length - shown.length} more Sass options`] : []),
    ...(custom ? [code('_custom.scss')] : []),
    ...(tokens ? [code('tokens.css')] : [])
  ])
}

// The items of every source's *Known gaps*, once each.
function composeGaps(sources) {
  const items = sources
    .flatMap(({ name }) => readSection(configDir(name), 'Known gaps').split(/\n(?=- )/))
    .map(item => item.trim())
    .filter(item => item && item !== 'None known.')
  return [...new Set(items)].join('\n') || 'None known.'
}

function composeReadme(name, sources) {
  const names = sources.map(source => source.name)
  const changes = sources.map(source => [source.name, describeSource(source)])
    .map(([source, sets]) => `${code(source)} sets ${sets || 'nothing'}`)
  const links = section => sources.map(source => `[${code(source.name)}](../${source.name}/README.md#${section})`)
  const description = `${listFormat.format(names.map(source => code(source)))} combined, a later one winning over an earlier one: ${changes.join('; ')}.`
  const lists = [
    `- What ${listFormat.format(links('what-it-stresses'))} stress, together.`,
    `- The pages of ${listFormat.format(links('pages-to-check'))}.`
  ]

  return fs.readFileSync(path.join(root, 'scripts/templates/config/README.md'), 'utf8')
    .replaceAll('__NAME__', name)
    .replace('Category: __CATEGORY__', () => `Category: combos\n\nComposed from: ${names.join(', ')}`)
    .replace('__DESCRIPTION__', () => description)
    .replace(/^- $/gm, () => lists.shift())
    .replace(/<!--[\s\S]*?-->\n\n/g, '')
    .replace('None known.', () => composeGaps(sources))
}

// Reads a config: its parsed main.scss, and its other two files when they do
// something, so not a copy of the template nor a _custom.scss nothing loads.
function readSource(name) {
  const dir = configDir(name)
  const read = file => (fs.existsSync(path.join(dir, file)) ? fs.readFileSync(path.join(dir, file), 'utf8') : '')
  const main = parseMain(read('main.scss'))
  return {
    name,
    main,
    custom: main.custom && !sameAsDefault(dir, '_custom.scss') ? read('_custom.scss') : '',
    tokens: sameAsDefault(dir, 'tokens.css') ? '' : read('tokens.css')
  }
}

// Writes configs/<name>/ from the configs in `from`, in order of precedence,
// and updates the configs table. Everything is checked and built before the
// first write. Throws on a bad name, a missing or unsupported config, an
// existing folder without `force`, and configs that contradict each other.
// Returns the `overrides` and the `merged` maps, as lines to print.
export function composeConfig({ name, from, force = false }) {
  if (!NAME_PATTERN.test(name ?? '')) {
    throw new Error(`Invalid name \`${name ?? ''}\`: use lowercase letters, digits and dashes`)
  }

  if (name === 'default') {
    throw new Error('`default` holds Bootstrap\'s defaults and stays pristine. Pick another name.')
  }

  if (new Set(from).size < 2 || new Set(from).size < from.length) {
    throw new Error('Give at least two configs, each one once')
  }

  if (from.includes(name)) {
    throw new Error(`\`${name}\` is one of the configs to combine. Pick another name.`)
  }

  const missing = from.filter(source => !NAME_PATTERN.test(source) || !fs.existsSync(path.join(configDir(source), 'main.scss')))
  if (missing.length > 0) {
    throw new Error(`Unknown config ${listFormat.format(missing.map(source => code(source)))}`)
  }

  const target = configDir(name)
  if (fs.existsSync(target) && !force) {
    throw new Error(`configs/${name}/ already exists. Add --force to overwrite it, README.md included.`)
  }

  const problems = []
  let sources = from.flatMap(source => {
    try {
      return [readSource(source)]
    } catch (error) {
      problems.push(`Can't combine \`${source}\`: its main.scss ${error.message}`)
      return []
    }
  })

  const prefixes = sources.filter(({ main }) => main.prefix !== undefined)
  const prefix = prefixes[0]?.main.prefix
  const otherPrefix = prefixes.find(({ main }) => main.prefix !== prefix)
  if (otherPrefix) {
    problems.push(`\`${prefixes[0].name}\` and \`${otherPrefix.name}\` set different prefixes: "${prefix}" and "${otherPrefix.main.prefix}"`)
  }

  const variables = sources.flatMap(({ name, main }) => main.variables.map(variable => ({ ...variable, config: name })))
  for (const [key, entries] of groupByKey(variables)) {
    if (new Set(entries.map(({ value }) => flatten(value))).size > 1) {
      problems.push(`The configs declare \`${key}\` with different values: ${entries.map(({ config, value }) => `${flatten(value)} (${config})`).join(', ')}`)
    }
  }

  if (problems.length > 0) {
    throw new Error(problems.join('\n'))
  }

  if (prefix !== undefined) {
    // A token written `--bs-*` is only Bootstrap's under the default prefix. Unprefixed, it follows any.
    const unprefix = css => css.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|--bs-/g, match => (match === '--bs-' ? '--' : match))
    sources = sources.map(source => ({ ...source, custom: unprefix(source.custom), tokens: unprefix(source.tokens) }))
  }

  const template = file => fs.readFileSync(path.join(configDir('default'), file), 'utf8')
  const { content, overrides, merged } = composeMain(sources, prefix)
  const files = {
    'main.scss': content,
    '_custom.scss': composeCustom(sources, template('_custom.scss')),
    'tokens.css': composeTokens(sources, prefix, template('tokens.css')),
    'README.md': composeReadme(name, sources)
  }

  fs.mkdirSync(target, { recursive: true })
  for (const [file, text] of Object.entries(files)) {
    fs.writeFileSync(path.join(target, file), text)
  }

  updateConfigsReadme()
  return { overrides, merged }
}
