import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, test } from 'node:test'
import { themePartials } from '../lib/themes.mjs'

describe('themePartials', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'themes-'))
  after(() => fs.rmSync(dir, { recursive: true, force: true }))

  const write = (file, content = '') => {
    fs.mkdirSync(path.dirname(path.join(dir, 'scss', file)), { recursive: true })
    fs.writeFileSync(path.join(dir, 'scss', file), content)
  }

  write('_alert.scss', '.alert { color: var(--theme-fg, var(--fg-body)); }')
  write('_breadcrumb.scss', '.breadcrumb { color: var(--fg-2); }')
  write('forms/_check.scss', '.check:checked { background: var(--theme-bg, var(--primary-bg)); }')
  write('forms/index.scss', '@forward "check";')
  write('bootstrap.scss', '@use "alert";')
  write('_theme.scss', '// var(--theme- in a definition file')
  write('mixins/_focus-ring.scss', '// var(--theme-focus-ring)')
  write('tests/_alert.test.scss', '// var(--theme-fg)')

  test('lists the component partials, sorted, with whether they read a theme token', () => {
    assert.deepEqual(themePartials(dir), [
      { file: '_alert.scss', name: 'alert', themed: true },
      { file: '_breadcrumb.scss', name: 'breadcrumb', themed: false },
      { file: 'forms/_check.scss', name: 'forms/check', themed: true }
    ])
  })
})
