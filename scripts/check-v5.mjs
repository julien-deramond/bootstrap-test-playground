#!/usr/bin/env node
// Compares configs/v5/ with Bootstrap 5.3 itself: the same custom properties and
// the same components, each written in its own version's markup, in light and
// dark. Bootstrap 5's CSS can't style v6 markup, so the two never share a page;
// they share a list of what to measure (scripts/lib/v5-reference.mjs).
//
// The v5 side is the pinned `bootstrap5` dev dependency (bootstrap@5.3.x), the v6 side
// is configs/v5/main.scss compiled like every config, so a Bootstrap update that
// moves a token the config relied on shows up here.
// Usage: npm run check-v5 [-- --all]
//   --all prints every difference, listed or not.
//   Differences listed in scripts/known-v5.mjs are expected.

import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { loadEnv } from 'vite'
import { bootstrapSource } from './lib/bootstrap.mjs'
import { compileConfig } from './lib/compile.mjs'
import { root } from './lib/configs.mjs'
import {
  normalizeText, parseRgb, PROBES, sameColor, sameLength, TOKENS
} from './lib/v5-reference.mjs'
import known from './known-v5.mjs'

const showAll = process.argv.includes('--all')
const SCHEMES = ['light', 'dark']
const COLOR_PROPERTY = /color$/

const bootstrap = bootstrapSource(loadEnv('production', root, ''))
const bootstrapDir = bootstrap.dir ?? path.join(root, 'node_modules/bootstrap')
const v5Css = fs.readFileSync(path.join(root, 'node_modules/bootstrap5/dist/css/bootstrap.css'), 'utf8')
const v6Css = (await compileConfig(path.join(root, 'configs/v5/main.scss'), { bootstrapDir })).css

// Runs in the page: the computed values of the tokens and of the probes.
async function measure({ tokens, probes, scheme, side }) {
  document.documentElement.setAttribute('data-bs-theme', scheme)
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const toRgba = value => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = '#000'
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    return `rgba(${r}, ${g}, ${b}, ${Math.round(a / 255 * 100) / 100})`
  }

  const stage = document.createElement('div')
  document.body.append(stage)
  const rootStyle = getComputedStyle(document.documentElement)
  const result = { tokens: {}, probes: {} }

  for (const [v5Name, v6Name, kind] of tokens) {
    const name = side === 'v5' ? v5Name : v6Name
    if (rootStyle.getPropertyValue(name).trim() === '') {
      result.tokens[v5Name] = 'undefined'
      continue
    }

    const el = document.createElement('div')
    stage.append(el)
    if (kind === 'color') {
      el.style.backgroundColor = `var(${name})`
      result.tokens[v5Name] = toRgba(getComputedStyle(el).backgroundColor)
    } else if (kind === 'length') {
      el.style.marginLeft = `var(${name})`
      result.tokens[v5Name] = getComputedStyle(el).marginLeft
    } else if (kind === 'shadow') {
      el.style.boxShadow = `var(${name})`
      result.tokens[v5Name] = getComputedStyle(el).boxShadow
    } else if (/family|mono/.test(name)) {
      el.style.fontFamily = `var(${name})`
      result.tokens[v5Name] = getComputedStyle(el).fontFamily
    } else {
      result.tokens[v5Name] = rootStyle.getPropertyValue(name).trim()
    }

    el.remove()
  }

  for (const probe of probes) {
    stage.innerHTML = probe.html
    const read = (el, props) => {
      const style = getComputedStyle(el)
      return Object.fromEntries(props.map(prop => {
        const value = style.getPropertyValue(prop)
        if (prop.endsWith('color')) {
          const edge = /^border-(\w+)-color$/.exec(prop)
          if (edge && (style.getPropertyValue(`border-${edge[1]}-style`) === 'none' || style.getPropertyValue(`border-${edge[1]}-width`) === '0px')) {
            return [prop, 'none']
          }

          const rgba = toRgba(value)
          return [prop, rgba.endsWith(', 0)') ? 'none' : rgba]
        }

        return [prop, value]
      }))
    }

    const el = stage.querySelector('#probe')
    result.probes[probe.name] = read(el, probe.props)
    if (probe.inner) {
      Object.assign(result.probes[probe.name], Object.fromEntries(Object.entries(read(stage.querySelector(probe.inner.selector), probe.inner.props)).map(([prop, value]) => [`${probe.inner.selector} ${prop}`, value])))
    }
  }

  return result
}

function same(prop, a, b) {
  if (a === b) {
    return true
  }

  if (COLOR_PROPERTY.test(prop) || a.startsWith('rgba(')) {
    const x = parseRgb(a)
    const y = parseRgb(b)
    return Boolean(x && y && sameColor(x, y))
  }

  if (/^-?[\d.]+px$/.test(a) && /^-?[\d.]+px$/.test(b)) {
    return sameLength(a, b)
  }

  return normalizeText(a) === normalizeText(b)
}

const browser = await chromium.launch()
const differences = []
try {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })
  for (const scheme of SCHEMES) {
    const sides = {}
    for (const side of ['v5', 'v6']) {
      const page = await context.newPage()
      page.setDefaultTimeout(30_000)
      await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${side === 'v5' ? v5Css : v6Css}</style></head><body></body></html>`)
      sides[side] = await page.evaluate(measure, {
        tokens: TOKENS,
        probes: PROBES.map(probe => ({ name: probe.name, html: probe[side], props: probe.props, inner: probe.inner })),
        scheme,
        side
      })
      await page.close()
    }

    for (const [name] of TOKENS) {
      const a = sides.v5.tokens[name]
      const b = sides.v6.tokens[name]
      if (!same(name, a, b)) {
        differences.push({ key: `token ${name} ${scheme}`, v5: a, v6: b })
      }
    }

    for (const probe of PROBES) {
      for (const prop of Object.keys(sides.v5.probes[probe.name])) {
        const a = sides.v5.probes[probe.name][prop]
        const b = sides.v6.probes[probe.name][prop]
        if (!same(prop, a, b)) {
          differences.push({ key: `${probe.name}.${prop} ${scheme}`, v5: a, v6: b })
        }
      }
    }
  }
} finally {
  await browser.close()
}

const unlisted = differences.filter(({ key }) => !(key in known))
const stale = Object.keys(known).filter(key => differences.every(difference => difference.key !== key))
const shown = showAll ? differences : unlisted

for (const { key, v5, v6 } of shown) {
  console.log(`${known[key] ? 'known   ' : 'DIFFERS '} ${key}\n           v5: ${v5}\n           v6: ${v6}`)
}

for (const key of stale) {
  console.log(`STALE    ${key}: listed in scripts/known-v5.mjs but no longer differs`)
}

const total = TOKENS.length * SCHEMES.length + PROBES.reduce((sum, probe) => sum + probe.props.length + (probe.inner?.props.length ?? 0), 0) * SCHEMES.length
console.log(`\ncheck-v5: ${total} values compared, ${differences.length} differ (${differences.length - unlisted.length} known, ${unlisted.length} not), ${stale.length} stale entries`)
process.exit(unlisted.length || stale.length ? 1 : 0)
