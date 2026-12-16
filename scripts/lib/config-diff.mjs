// What a config changes compared with another: both compiled the way Vite
// does, `main.scss` then `tokens.css` on top, and compared declaration by
// declaration (see css-diff.mjs). Shared by `npm run diff-config` and the
// Vite plugin that serves the toolbar's "What it changes" list.
import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_PREFIX, readPrefix } from '../../postcss.config.js'
import { compileConfig, processCss } from './compile.mjs'
import { configDir, configsDir, NAME_PATTERN, root, workingDir } from './configs.mjs'
import { declarations, diffDeclarations } from './css-diff.mjs'

const quiet = { warn() {}, debug() {} }

// A config name, `working` for src/styles/, or a folder holding a main.scss,
// like a reproduction under issues/. Returns `{ label, dir }`.
export function resolveStyles(name) {
  if (name === 'working') {
    return { label: 'working', dir: workingDir }
  }

  if (NAME_PATTERN.test(name) && fs.existsSync(path.join(configDir(name), 'main.scss'))) {
    return { label: name, dir: configDir(name) }
  }

  const dir = path.resolve(name)
  if (fs.existsSync(path.join(dir, 'main.scss'))) {
    return { label: path.relative(root, dir) || dir, dir }
  }

  throw new Error(`No config named "${name}" in ${path.relative(root, configsDir)}/, and no main.scss in ${dir}`)
}

const read = file => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')

// The prefix a stylesheet's marker asks for (see postcss.config.js). Sass
// keeps the marker from main.scss and from what it loads, like _custom.scss.
const prefixOf = (...sources) => sources.map(source => readPrefix(source)).find(prefix => prefix !== undefined) ?? DEFAULT_PREFIX

// The two stylesheets of a folder, in the order the page loads them:
// `{ main, tokens }`, each `{ css, prefix }`.
export async function compileStyles(dir, { bootstrapDir }) {
  const main = await compileConfig(path.join(dir, 'main.scss'), { bootstrapDir, logger: quiet })
  const tokensFile = path.join(dir, 'tokens.css')
  const tokensSource = read(tokensFile)
  const tokens = tokensSource ? await processCss(tokensSource, tokensFile) : undefined
  return {
    main: { css: main.root, prefix: prefixOf(read(path.join(dir, 'main.scss')), read(path.join(dir, '_custom.scss'))) },
    tokens: tokens && { css: tokens.root, prefix: prefixOf(tokensSource) }
  }
}

const sheets = ({ main, tokens }) => [main, ...(tokens ? [tokens] : [])]

// `{ a, b, tokens: { added, removed, changed }, rules: { added, removed, changed } }`.
export async function diffConfigs(a, b, { bootstrapDir }) {
  const [left, right] = await Promise.all([a, b].map(name => compileStyles(resolveStyles(name).dir, { bootstrapDir })))
  return { a, b, ...diffDeclarations(declarations(sheets(left)), declarations(sheets(right))) }
}

// What the toolbar lists for a config (or `working`) against `default`:
// its token changes, the counts of rule changes, and `dist`, the token
// changes of its tokens.css alone on top of the defaults, which is all that
// applies with `?css=dist`. `defaults`, the compiled `default` config from
// compileStyles(), saves compiling it again for every config.
export async function configChanges(name, { bootstrapDir, defaults }) {
  const [base, config] = await Promise.all([defaults ?? compileStyles(configDir('default'), { bootstrapDir }), compileStyles(resolveStyles(name).dir, { bootstrapDir })])
  const full = diffDeclarations(declarations(sheets(base)), declarations(sheets(config)))
  const dist = diffDeclarations(declarations(sheets(base)), declarations(sheets({ main: base.main, tokens: config.tokens })))
  return {
    a: 'default',
    b: name,
    tokens: full.tokens,
    rules: {
      added: full.rules.added.length,
      removed: full.rules.removed.length,
      changed: full.rules.changed.length
    },
    dist: { tokens: dist.tokens }
  }
}
