// Stands in for the `@bootstrap` import of the docs' snippets.js, which
// src/js/generated/snippets.js copies as is (vite.config.js aliases
// `@bootstrap` here). The docs import Bootstrap's own modules; the playground
// hands over whichever build src/js/bootstrap.js loaded, source or dist.
//
// Every name snippets.js imports has to be exported here. The kitchen sink
// sync warns about a missing one, and so do the unit tests
// (scripts/__tests__/kitchen-sink.test.mjs).
import bootstrap from './bootstrap.js'

export const {
  Carousel,
  Datepicker,
  Popover,
  Toast,
  Tooltip
} = bootstrap
