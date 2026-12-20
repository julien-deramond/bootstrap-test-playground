// Collects the records of scripts/lib/token-audit.mjs from a config's compiled
// CSS, each with its Sass `file:line` through the source map. Used by
// scripts/audit-tokens.mjs and by vite.config.js for `virtual:playground-tokens`,
// the default config's tokens on pages/tokens.html.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_PREFIX, readPrefix } from '../../postcss.config.js'
import { bootstrapScssFiles } from './bootstrap.mjs'
import { compileConfig, processCss } from './compile.mjs'
import { root } from './configs.mjs'
import { analyze, recordsOf, unprefixWith } from './token-audit.mjs'

const quiet = { warn() {}, debug() {} }

// `bootstrapDir`: the Bootstrap under test. `folders`: the config folders
// whose own Sass and CSS files may declare tokens.
export function tokenSources({ bootstrapDir, folders }) {
  // `node_modules/bootstrap/scss/_chip.scss:42` → `bootstrap/scss/_chip.scss:42`
  function where(node) {
    const { start, input } = node.source ?? {}
    if (!start) {
      return ''
    }

    const origin = input.map ? input.origin(start.line, start.column) : { file: input.file, line: start.line }
    if (!origin?.file) {
      return ''
    }

    const file = origin.file.startsWith('file:') ? fileURLToPath(origin.file) : origin.file
    const shown = file.startsWith(bootstrapDir + path.sep) ? `bootstrap/${path.relative(bootstrapDir, file)}` : path.relative(root, file)
    return `${shown}:${origin.line}`
  }

  // Token maps are written out by one mixin, so a definition's source map points
  // to `mixins/_tokens.scss`. Point to the map entry (`--chip-bg: …,`) instead.
  const unprefix = name => name.replace(/^--bs-/, '--')
  const declarations = new Map()
  const configFiles = folders.flatMap(dir => fs.readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(entry => entry.isFile() && /\.(scss|css)$/.test(entry.name))
    .map(entry => path.join(entry.parentPath, entry.name)))
  for (const file of [...bootstrapScssFiles(bootstrapDir), ...configFiles]) {
    for (const [index, line] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
      const name = line.match(/^\s*(--[\w-]+)\s*:/)?.[1]
      if (name && !declarations.has(unprefix(name))) {
        declarations.set(unprefix(name), where({ source: { start: { line: index + 1 }, input: { file } } }))
      }
    }
  }

  const definedAt = (token, node) => {
    const at = where(node)
    return at.includes('/mixins/') ? declarations.get(token) ?? at : at
  }

  // A config folder's compiled `main.scss`, then its `tokens.css`, as
  // records, with the function that strips its prefix.
  async function collect(folder) {
    const { root: main } = await compileConfig(path.join(folder, 'main.scss'), { bootstrapDir, logger: quiet, sourceMap: true })
    const tokensFile = path.join(folder, 'tokens.css')
    const roots = [main]
    if (fs.existsSync(tokensFile)) {
      roots.push((await processCss(fs.readFileSync(tokensFile, 'utf8'), tokensFile)).root)
    }

    const prefix = readPrefix(fs.readFileSync(path.join(folder, 'main.scss'), 'utf8')) ?? DEFAULT_PREFIX
    const strip = unprefixWith(prefix)
    const records = recordsOf(roots, { where, definedWhere: decl => definedAt(strip(decl.prop), decl) })
    return { records, prefix, unprefix: strip }
  }

  return {
    collect,
    async audit(folder) {
      const { records: found, unprefix: strip } = await collect(folder)
      return analyze(found, strip)
    }
  }
}
