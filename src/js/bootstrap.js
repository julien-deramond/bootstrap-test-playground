// Bootstrap's JavaScript, compiled from its TypeScript source like the CSS is
// compiled from Sass, so the playground always runs the branch's current code.
// With `?js=dist` (or the toolbar's Source switch), the js/dist/ modules
// instead, what `import 'bootstrap'` gives users, built from the same source
// (vite.config.js aliases it). Only one of the two ever loads.
//
// src/js/main.js imports this module dynamically, after the work that doesn't
// need Bootstrap, and src/js/snippets-shim.js re-exports it for the docs'
// snippets.js.
const jsSource = window.playgroundPrefs?.effective().js === 'dist' ? 'dist' : 'src'
const bootstrap = jsSource === 'dist' ? await import('bootstrap') : await import('bootstrap/js/src/index.ts')

export default bootstrap
