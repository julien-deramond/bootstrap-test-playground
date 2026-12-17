// Which Sass partials read the generic `--theme-*` tokens that `.theme-*`
// classes set. scripts/audit-themes.mjs checks the list against
// scripts/known-themes.mjs, and vite.config.js serves it to
// pages/theme-matrix.html as `virtual:theme-partials`.
import fs from 'node:fs'
import path from 'node:path'
import { bootstrapScssFiles } from './bootstrap.mjs'

// Files that define things rather than style a component, or only forward
// others: the entry points (bootstrap.scss…), folder indexes, the config,
// color and theme definitions, `root`, the functions, the mixins, the layout
// partials and the utilities API.
const SKIP = /^(bootstrap(-[\w-]+)?\.scss|(.+\/)?index\.scss|_(config|colors|theme|root|functions)\.scss|mixins\/.*|layout\/.*|utilities\/_api\.scss)$/

// Every component partial of a Bootstrap checkout, sorted, with whether it
// reads a theme token: `{ file: 'forms/_check.scss', name: 'forms/check',
// themed: true }`.
export function themePartials(bootstrapDir) {
  const scssDir = path.join(bootstrapDir, 'scss')
  return bootstrapScssFiles(bootstrapDir)
    .map(file => path.relative(scssDir, file).split(path.sep).join('/'))
    .filter(file => !SKIP.test(file))
    .sort()
    .map(file => ({
      file,
      name: file.replace(/(^|\/)_/, '$1').replace(/\.scss$/, ''),
      themed: fs.readFileSync(path.join(scssDir, file), 'utf8').includes('var(--theme-')
    }))
}
