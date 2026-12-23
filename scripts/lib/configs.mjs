// Shared helpers for configs: folders holding the three style files that shape
// Bootstrap here (src/styles/, configs/<name>/, issues/<name>/).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_PREFIX, readPrefix } from '../../postcss.config.js'

// PLAYGROUND_ROOT points the scripts at another tree: the unit tests run them in a temp folder.
export const root = process.env.PLAYGROUND_ROOT ? path.resolve(process.env.PLAYGROUND_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const configsDir = path.join(root, 'configs')
export const workingDir = path.join(root, 'src/styles')
export const STYLE_FILES = ['main.scss', '_custom.scss', 'tokens.css']
export const NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/
export const REPOSITORY_URL = 'https://github.com/julien-deramond/bootstrap-test-playground'

// What a config customizes, in the order the toolbar, the home page and the
// configs table list them. A config picks one with a `Category: <id>` line
// in its README.md; without one, it lands in `other`.
export const CATEGORIES = [
  { id: 'baseline', label: 'Baseline', description: 'Bootstrap\'s defaults, the reference for every other config.' },
  { id: 'shape', label: 'Shape', description: 'Radii, from square corners to pills.' },
  { id: 'color', label: 'Color', description: 'Palettes, theme colors and color modes.' },
  { id: 'typography', label: 'Typography', description: 'Font families, the type scale, weights and the root font size.' },
  { id: 'layout', label: 'Layout and density', description: 'Breakpoints, containers, grids, spacing and control sizes.' },
  { id: 'options', label: 'Options', description: 'The `$enable-*` flags for shadows, motion, pointers and scrolling.' },
  { id: 'sass', label: 'Sass API and build', description: 'The custom property prefix, the utility API, mixins and functions, and partial imports.' },
  { id: 'themes', label: 'Themes', description: 'Complete looks that combine all of the above.' },
  { id: 'combos', label: 'Combinations', description: 'Combinations of the configs above, written by `npm run compose-config`.' },
  { id: 'other', label: 'Other', description: 'Configs without a `Category:` line in their README.md.' }
]

export function configDir(name) {
  return path.join(configsDir, name)
}

export function listConfigs() {
  if (!fs.existsSync(configsDir)) {
    return []
  }

  return fs.readdirSync(configsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fs.existsSync(path.join(configsDir, entry.name, 'main.scss')))
    .map(entry => {
      const dir = path.join(configsDir, entry.name)
      return {
        name: entry.name,
        description: readDescription(dir),
        category: readCategory(dir),
        tokensOnly: isTokensOnly(dir),
        colorModes: readColorModes(dir),
        // The custom property prefix, `bs-` unless main.scss picks another:
        // a base with another prefix takes no layer (src/js/config-composition.js).
        prefix: readPrefix(fs.readFileSync(path.join(dir, 'main.scss'), 'utf8')) ?? DEFAULT_PREFIX
      }
    })
    .sort((a, b) => (a.name === 'default' ? -1 : (b.name === 'default' ? 1 : a.name.localeCompare(b.name))))
}

// The configs the visual suite screenshots: VISUAL_CONFIGS (names or
// compositions like `square+dark-first`, or `all`; default `working`), plus,
// with VISUAL_COMBOS=pairwise, every pair of the tokens-only configs other
// than `default`, the first name alphabetically as the base.
export function visualConfigs({ VISUAL_CONFIGS: value, VISUAL_COMBOS: combos } = {}) {
  if (combos && combos !== 'pairwise') {
    throw new Error(`Unknown VISUAL_COMBOS \`${combos}\`: the only value is \`pairwise\``)
  }

  const selected = value === 'all' ?
    ['working', ...listConfigs().map(({ name }) => name)] :
    (value || 'working').split(',').map(name => name.trim()).filter(Boolean)

  if (!combos) {
    return selected
  }

  const layers = listConfigs().filter(({ name, tokensOnly }) => tokensOnly && name !== 'default')
  const pairs = layers.flatMap((base, i) => layers.slice(i + 1).map(layer => `${base.name}+${layer.name}`))
  return [...new Set([...selected, ...pairs])]
}

// Every folder that compiles its own copy of Bootstrap: the working copy,
// then configs/<name>/ and issues/<name>/.
export function styleFolders() {
  return [
    workingDir,
    ...[configsDir, path.join(root, 'issues')].flatMap(dir => (fs.existsSync(dir) ?
      fs.readdirSync(dir, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, 'main.scss')))
        .map(entry => path.join(dir, entry.name))
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) :
      []))
  ]
}

function readReadme(dir) {
  const readme = path.join(dir, 'README.md')
  return fs.existsSync(readme) ? fs.readFileSync(readme, 'utf8') : ''
}

// A README block that isn't the description: a heading, a comment, the
// `Category:` line or the `Composed from:` line of compose-config.
export const isMetaBlock = block => /^(#|<!--|Category:|Composed from:)/.test(block.trim())

// First paragraph of the config's README.md, if any.
export function readDescription(dir) {
  const paragraph = readReadme(dir).split(/\n\s*\n/).find(block => block.trim() && !isMetaBlock(block))
  return paragraph ? paragraph.replace(/\s+/g, ' ').trim() : ''
}

const CATEGORY_LINE = /^Category:[ \t]*(\S*)[ \t]*$/m

// The id on the README's `Category:` line, as written: it may not be one of
// CATEGORIES (see unknownCategories). Empty when there's no such line.
export function readCategoryLine(dir) {
  return readReadme(dir).match(CATEGORY_LINE)?.[1] ?? ''
}

// The config's category id, `other` when it has none or an unknown one.
export function readCategory(dir) {
  const id = readCategoryLine(dir)
  return CATEGORIES.some(category => category.id === id) ? id : 'other'
}

// Configs whose `Category:` line names no category, for configs-table.
export function unknownCategories() {
  return listConfigs()
    .map(({ name }) => ({ name, id: readCategoryLine(configDir(name)) }))
    .filter(({ id }) => id && CATEGORIES.every(category => category.id !== id))
}

// Sets the README's `Category:` line, or adds it after the description.
export function writeCategory(readme, id) {
  const content = fs.readFileSync(readme, 'utf8')
  if (CATEGORY_LINE.test(content)) {
    fs.writeFileSync(readme, content.replace(CATEGORY_LINE, `Category: ${id}`))
    return
  }

  // Blocks and the blank lines between them, so the rest stays byte for byte.
  const parts = content.split(/(\n\s*\n)/)
  const index = parts.findIndex((part, i) => i % 2 === 0 && part.trim() && !isMetaBlock(part))
  parts.splice(index === -1 ? 1 : index + 1, 0, '\n\n', `Category: ${id}`)
  fs.writeFileSync(readme, parts.join(''))
}

// The configs a composed config was written from (compose-config), or none.
export function readComposedFrom(dir) {
  return readReadme(dir).match(/^Composed from:(.*)$/m)?.[1].split(',').map(name => name.trim()).filter(Boolean) ?? []
}

// Body of a `## <heading>` section of the config's README.md, comments removed.
export function readSection(dir, heading) {
  const sections = readReadme(dir).split(/^## /m).slice(1)
  const section = sections.find(text => text.split('\n', 1)[0].trim().toLowerCase() === heading.toLowerCase())
  return section ? section.slice(section.indexOf('\n') + 1).replace(/<!--[\s\S]*?-->/g, '').trim() : ''
}

// Tracking issues of this repository linked from the README's "Known gaps".
export function readKnownGaps(dir) {
  const pattern = new RegExp(`${REPOSITORY_URL}/issues/(\\d+)`, 'g')
  return [...new Set([...readSection(dir, 'Known gaps').matchAll(pattern)].map(match => Number(match[1])))]
}

// Custom color modes a config defines, besides light and dark: the names in
// its `[data-bs-theme="…"]` selectors and `color-mode(…)` calls, comments
// aside. The toolbar offers them next to Auto, Light and Dark.
export function readColorModes(dir) {
  const modes = new Set()
  for (const file of STYLE_FILES) {
    const source = path.join(dir, file)
    if (!fs.existsSync(source)) {
      continue
    }

    const code = fs.readFileSync(source, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const [, attribute, mixin] of code.matchAll(/data-bs-theme="([\w-]+)"|color-mode\(\s*"?([\w-]+)/g)) {
      const name = attribute ?? mixin
      if (!['light', 'dark'].includes(name)) {
        modes.add(name)
      }
    }
  }

  return [...modes]
}

// The Bootstrap partials a config's main.scss loads (`root`, `forms`,
// `utilities/api`…), or null when it loads all of Bootstrap through
// `bootstrap/scss/bootstrap`, as most do. configs/partial/ loads a few.
export function readPartials(dir) {
  const code = fs.readFileSync(path.join(dir, 'main.scss'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const partials = [...code.matchAll(/@use\s+["']bootstrap\/scss\/([\w/-]+)["']/g)].map(match => match[1])
  return partials.includes('bootstrap') ? null : partials
}

// A config whose main.scss and _custom.scss don't differ from the default's,
// comments aside, only changes tokens.css: it also applies on top of the
// prebuilt dist (?css=dist), where Sass can't reach. A config that changes the
// custom property prefix doesn't: dist keeps `--bs-`.
export function isTokensOnly(dir) {
  if (readPrefix(fs.readFileSync(path.join(dir, 'main.scss'), 'utf8')) !== undefined) {
    return false
  }

  return ['main.scss', '_custom.scss'].every(file => sameAsDefault(dir, file))
}

// Whether a config's style file does what the default's does, comments aside.
export function sameAsDefault(dir, file) {
  const code = source => (fs.existsSync(source) ?
    fs.readFileSync(source, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ').trim() :
    '')

  return code(path.join(dir, file)) === code(path.join(configDir('default'), file))
}

// The table of configs in configs/README.md, generated from their READMEs.
const START = '<!-- configs-table:start (generated by npm run configs-table) -->'
const END = '<!-- configs-table:end -->'

// Escapes what would break a table cell.
const tableCell = text => text.replace(/\|/g, '\\|')

// One table per category, in CATEGORIES order.
function configsTable() {
  const configs = listConfigs()
  const row = ({ name, description, tokensOnly }) => {
    const gaps = readKnownGaps(configDir(name)).map(issue => `[#${issue}](${REPOSITORY_URL}/issues/${issue})`).join(', ')
    return `| [\`${name}\`](${name}/) | ${tableCell(description)} | ${gaps || '–'} | ${tokensOnly ? 'Yes' : 'No'} |`
  }

  const sections = CATEGORIES.map(category => ({ ...category, configs: configs.filter(config => config.category === category.id) }))
    .filter(category => category.configs.length > 0)
    .flatMap(({ label, description, configs }) => [
      `### ${label}`,
      '',
      description,
      '',
      '| Config | Description | Known gaps | Tokens only |',
      '| --- | --- | --- | --- |',
      ...configs.map(row),
      ''
    ])

  return [START, '', ...sections, END].join('\n')
}

// Replaces the generated block of configs/README.md, or appends it.
export function updateConfigsReadme({ check = false } = {}) {
  const readme = path.join(configsDir, 'README.md')
  const current = fs.readFileSync(readme, 'utf8')
  const table = configsTable()
  const start = current.indexOf(START)
  const end = current.indexOf(END)
  const next = start === -1 || end === -1 ?
    `${current.trimEnd()}\n\n${table}\n` :
    current.slice(0, start) + table + current.slice(end + END.length)

  if (!check && next !== current) {
    fs.writeFileSync(readme, next)
  }

  return next !== current
}

// Saves a config: copies the style files of `from` (`working` for src/styles/,
// or a config's name) into configs/<name>/, appends the tokens.css of each of
// `layers` (a composition, see src/js/config-composition.js), then `tokensCss`,
// to its tokens.css, starts its README.md from scripts/templates/config/ or swaps the
// description and category of the existing one, and updates the configs table.
// Shared by `npm run save-config` and the token editor's dev-only endpoint
// (vite.config.js). Throws on a bad name, `default`, an unknown category or
// base, and an existing config without `force`.
export function saveConfig({
  name, from = 'working', layers = [], tokensCss = '', description = '', category = '', force = false
}) {
  if (!name || !NAME_PATTERN.test(name)) {
    throw new Error(`Invalid name \`${name ?? ''}\`: use lowercase letters, digits and dashes`)
  }

  if (name === 'default') {
    throw new Error('`default` holds Bootstrap\'s defaults and stays pristine. Pick another name.')
  }

  if (category && CATEGORIES.every(({ id }) => id !== category)) {
    throw new Error(`Unknown category \`${category}\`. Pick one of: ${CATEGORIES.map(({ id }) => id).join(', ')}`)
  }

  const source = from === 'working' ? workingDir : configDir(from)
  if (!NAME_PATTERN.test(from) || !fs.existsSync(path.join(source, 'main.scss'))) {
    throw new Error(`Unknown config \`${from}\` to save from`)
  }

  const layerCss = layers.map(layer => {
    const file = path.join(configDir(layer), 'tokens.css')
    if (!NAME_PATTERN.test(layer) || !fs.existsSync(file)) {
      throw new Error(`Unknown config \`${layer}\` to layer`)
    }

    return fs.readFileSync(file, 'utf8')
  })
  const appended = [...layerCss, tokensCss].map(css => css.trim()).filter(Boolean)

  const target = configDir(name)
  const exists = fs.existsSync(target)
  if (exists && !force) {
    throw new Error(`configs/${name}/ already exists. Add --force to overwrite it.`)
  }

  copyStyles(source, target, (content, file) => (file === 'tokens.css' && appended.length > 0 ? `${[content.trimEnd(), ...appended].join('\n\n')}\n` : content))

  // A new config gets the template. An existing one keeps its README, and a
  // description replaces only its first paragraph.
  const readme = path.join(target, 'README.md')
  const isNew = !fs.existsSync(readme)
  if (isNew) {
    const template = fs.readFileSync(path.join(root, 'scripts/templates/config/README.md'), 'utf8')
    fs.writeFileSync(readme, template
      .replaceAll('__NAME__', name)
      .replaceAll('__CATEGORY__', category || 'other')
      .replaceAll('__DESCRIPTION__', description || 'Describe what this config tests, in one paragraph. The toolbar, the home page and the configs table show it.'))
  } else {
    if (description) {
      // Blocks and the blank lines between them, so the rest stays byte for byte.
      const parts = fs.readFileSync(readme, 'utf8').split(/(\n\s*\n)/)
      const index = parts.findIndex((part, i) => i % 2 === 0 && part.trim() && !isMetaBlock(part))
      if (index === -1) {
        parts.splice(1, 0, '\n\n', description)
      } else {
        parts[index] = description
      }

      fs.writeFileSync(readme, parts.join(''))
    }

    // An existing config keeps its category unless one is given.
    if (category) {
      writeCategory(readme, category)
    }
  }

  updateConfigsReadme()
  return { name, dir: target, isNew }
}

// Why the token editor's save endpoint refuses a request, or '' to accept it.
// Any page open in the same browser can post to the dev server: a JSON body
// makes a cross-origin request need a CORS preflight, and Vite answers
// preflights from any localhost origin, so the Origin must also be the
// server's own.
export function refuseSaveRequest({ method, contentType = '', origin = '', host = '' }) {
  if (method !== 'POST') {
    return 'Only POST'
  }

  if (!/^application\/json\s*(;|$)/i.test(contentType)) {
    return 'Only Content-Type: application/json'
  }

  let originHost = ''
  try {
    originHost = new URL(origin).host
  } catch {}

  return originHost && originHost === host ? '' : 'Only from the dev server\'s own pages'
}

export function copyStyles(fromDir, toDir, transform = content => content) {
  fs.mkdirSync(toDir, { recursive: true })
  for (const file of STYLE_FILES) {
    const source = path.join(fromDir, file)
    if (fs.existsSync(source)) {
      fs.writeFileSync(path.join(toDir, file), transform(fs.readFileSync(source, 'utf8'), file))
    }
  }
}

export function fail(message) {
  console.error(message)
  process.exit(1)
}
