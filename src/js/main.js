// Shared entry for every playground page: loads Bootstrap's JavaScript
// (src/js/bootstrap.js, source or dist), runs the docs' own demo wiring
// (src/js/generated/snippets.js) and the playground's (src/js/examples.js), and
// mounts the playground toolbar.
import source, { onChange as onSourceChange } from 'virtual:bootstrap-source'
import { configs, initConfigs } from './configs.js'
import { initExamples, outsideExampleFrames } from './examples.js'
import { markChangedSections } from './last-update.js'
import { recordVisit } from './page-index.js'
import { initPseudo } from './pseudo.js'
import { initReproduction } from './reproduction.js'
import { mountToolbar } from './toolbar.js'

// The import is dynamic, so Bootstrap runs after DOMContentLoaded, and maybe
// after load. Several components only initialize from those events
// (#160), so replay the ones that fired meanwhile, as if Bootstrap had loaded
// with a plain script tag. A page's own inline module scripts are bundled
// after this module in a build, so they may run after both: they should check
// `document.readyState` rather than only listen for `load`.
const fired = new Set()
document.addEventListener('DOMContentLoaded', () => fired.add('DOMContentLoaded'), { once: true })
window.addEventListener('load', () => fired.add('load'), { once: true })

// Before the import: swapping stylesheets doesn't need Bootstrap's JavaScript,
// and starting early lets `load` wait for the swapped ones, as it always has.
const { swappable } = window.playgroundPrefs ? initConfigs(window.playgroundPrefs) : { swappable: false }

// Also before the import: a reproduction's dark copy has to exist before the
// page's own module scripts run, and they can start while this one awaits.
initReproduction()

// And `?pseudo=ar`, so components that measure their text (tooltips,
// scrollspy, carousels) start with the Arabic one.
initPseudo()

// Until Bootstrap's JavaScript and the demo wiring have run, the page isn't
// what users see: components like the navbars' overflow menu or the combobox
// change the layout when they start. The a11y suites wait for this flag.
window.playgroundStarting = true

// The docs' snippets.js, copied by `npm run sync-kitchen-sink`, imports
// Bootstrap too (through src/js/snippets-shim.js), so both arrive together and
// nothing awaits between Bootstrap and the toolbar.
const [{ default: bootstrap }, { default: initSnippets }] = await Promise.all([import('./bootstrap.js'), import('./generated/snippets.js')])

// Handy for poking at components from the browser console.
window.bootstrap = bootstrap

// `?freeze`: Bootstrap starts autoplaying carousels on window load, which comes
// after this module runs. snippets.js then sets them up as static carousels.
if (window.playgroundPrefs?.frozen) {
  for (const carousel of document.querySelectorAll('[data-bs-autoplay="true"]')) {
    carousel.dataset.bsAutoplay = 'false'
  }
}

// snippets.js sets up tooltips, popovers, static toasts and carousels, and the
// demos the examples wire by id.
outsideExampleFrames(initSnippets)
initExamples(bootstrap)

if (fired.has('DOMContentLoaded')) {
  document.dispatchEvent(new Event('DOMContentLoaded'))
}

if (fired.has('load')) {
  window.dispatchEvent(new Event('load'))
}

delete window.playgroundStarting

mountToolbar({
  source, onSourceChange, configs, swappable
})

// Badges on the kitchen sink sections the last Bootstrap update changed.
markChangedSections()

// For "Recently viewed" on the home page and in the page switcher.
if (!window.playgroundPrefs?.embedded) {
  recordVisit(location.pathname)
}
