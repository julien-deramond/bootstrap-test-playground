// Swaps the page's shared stylesheets (the <link data-playground-styles> tags
// pointing at src/styles/) for a saved config from configs/, adds the
// tokens.css of each layer of a composition (`square+dark-first`, see
// config-composition.js) after them, and with
// `css: 'dist'` the compiled main.scss for Bootstrap's dist/css/bootstrap.css,
// built from the same source (vite.config.js aliases it). The config's tokens.css still applies on top of
// dist; its Sass options can't. Pages without those links, like issue
// reproductions, keep their own styles.
import distCss from 'bootstrap/dist/css/bootstrap.css?url'
import configs, { categories } from 'virtual:playground-configs'
import { parseConfig } from './config-composition.js'

// The categories that have configs, in order, each with its configs.
export function groupConfigs(items = configs) {
  return categories
    .map(category => ({ ...category, configs: items.filter(config => config.category === category.id) }))
    .filter(category => category.configs.length > 0)
}

export function initConfigs(prefs) {
  let links = Object.fromEntries(
    [...document.querySelectorAll('link[data-playground-styles]')].map(link => [link.dataset.playgroundStyles, link])
  )
  const swappable = 'main' in links
  const working = Object.fromEntries(Object.entries(links).map(([key, link]) => [key, link.href]))
  let current = 'working|src'
  let warned = ''
  // The layers' tokens.css, in order, after the base's: `{ name, link }`.
  // Copies of the `tokens` link made here, so the HTML and the build keep
  // one link per key (`keepStyleMarkers` in vite.config.js).
  let layerLinks = []

  const loaded = link => new Promise(resolve => {
    link.addEventListener('load', resolve, { once: true })
    link.addEventListener('error', resolve, { once: true })
  })

  const swap = (key, href) => {
    const link = links[key]
    if (!link || link.href === href) {
      return Promise.resolve()
    }

    // Load the new stylesheet next to the old one and only then remove the
    // old one, so switching doesn't flash unstyled content.
    const next = link.cloneNode()
    next.href = href
    const done = loaded(next)
    link.after(next)
    links = { ...links, [key]: next }
    return done.then(() => link.remove())
  }

  // Puts the layers' links right after the base's tokens.css, in order:
  // reuses the ones already there, adds the new ones and removes the others.
  const setLayers = names => {
    const pending = []
    let anchor = links.tokens ?? links.main
    const next = names.map(name => {
      let link = layerLinks.find(item => item.name === name)?.link
      if (!link) {
        link = anchor.cloneNode()
        link.removeAttribute('data-playground-styles')
        link.dataset.playgroundLayer = name
        link.href = new URL(configs.find(config => config.name === name).tokens, location.href).href
        pending.push(loaded(link))
      }

      if (anchor.nextElementSibling !== link) {
        anchor.after(link)
      }

      anchor = link
      return { name, link }
    })

    for (const { link } of layerLinks.filter(item => !names.includes(item.name))) {
      link.remove()
    }

    layerLinks = next
    return Promise.all(pending)
  }

  prefs.setConfigHandler(({ config: value, css }) => {
    const pending = document.getElementById('playground-config-pending')
    const { base, layers, dropped } = parseConfig(value, configs)
    const key = `${[base, ...layers].join('+')}|${css === 'dist' ? 'dist' : 'src'}`
    if (swappable && dropped.length > 0 && warned !== value) {
      warned = value
      for (const { name, reason } of dropped) {
        console.warn(`[playground] config=${value}: left out \`${name}\`: ${reason}.`)
      }
    }

    if (!swappable || key === current) {
      pending?.remove()
      return
    }

    current = key
    const config = configs.find(item => item.name === base)
    const target = config ? { main: config.main, tokens: config.tokens } : { ...working }
    if (css === 'dist') {
      target.main = distCss
    }

    const swaps = Object.keys(links).map(key => swap(key, new URL(target[key], location.href).href))
    Promise.all([...swaps, setLayers(layers)]).then(() => pending?.remove())
  })

  return { swappable }
}

export {
  describeConfig, joinConfig, parseConfig, splitConfig, WORKING
} from './config-composition.js'
export { categories, default as configs } from 'virtual:playground-configs'
