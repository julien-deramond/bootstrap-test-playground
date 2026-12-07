// Fixed when `--nav-link-font-weight` is a key of `$nav-tokens` in
// `scss/_nav.scss`, with a weight or as a `null` token that inherits. A `null`
// token leaves nothing in the compiled CSS, so the spec reads the Sass source
// of the Bootstrap the playground builds with (`BOOTSTRAP_PATH` and `--pr`
// installs included) instead of measuring the page.
import fs from 'node:fs'
import path from 'node:path'
import { loadEnv } from 'vite'
import { bootstrapSource } from '../../scripts/lib/bootstrap.mjs'
import { root } from '../../scripts/lib/configs.mjs'
import { test } from '../../tests/issues/fixtures.js'

test('--nav-link-font-weight is a key of $nav-tokens', async ({ repro }) => {
  const { dir } = bootstrapSource(loadEnv('production', root, ''))
  const source = fs.readFileSync(path.join(dir ?? `${root}/node_modules/bootstrap`, 'scss/_nav.scss'), 'utf8')
  const map = source.match(/^\$nav-tokens: defaults\(\s*\(([\s\S]*?)\n {2}\),\s*\$nav-tokens\s*\);/m)?.[1]

  if (map === undefined) {
    throw new Error('the $nav-tokens map was not found in scss/_nav.scss')
  }

  const declared = /^\s*--nav-link-font-weight:/m.test(map)
  repro.verdict(declared, declared ? '--nav-link-font-weight is a key of $nav-tokens' : '--nav-link-font-weight is not a key of $nav-tokens')
})
