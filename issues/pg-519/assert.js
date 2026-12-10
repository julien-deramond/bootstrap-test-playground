// Fixed when the compiled default CSS has at least one `@media print` rule
// that sets `display`, so an element can be hidden or shown in print (the
// v5 `d-print-none` and `d-print-block`, or `.print:d-none` in v6). Walks every
// style sheet of the page, through cascade layers and nested rules. Today the
// default build has no `@media print` rule at all.
const ready = () => new Promise(resolve => {
  const check = () => (document.readyState === 'complete' ? resolve() : setTimeout(check, 50))
  check()
})

const isPrint = rule => rule instanceof CSSMediaRule &&
  [...rule.media].some(query => /(^|\s|,)print(\s|,|$)/.test(query) && !query.startsWith('not '))

// Counts the rules under `rules` that set `display`, nested rules included.
const countDisplay = rules => [...rules].reduce((total, rule) => {
  const own = rule.style && rule.style.getPropertyValue('display') !== '' ? 1 : 0
  return total + own + (rule.cssRules ? countDisplay(rule.cssRules) : 0)
}, 0)

// Returns { printRules, withDisplay } for a list of rules, looking inside
// layers, `@supports` and other grouping rules.
const scan = rules => [...rules].reduce((acc, rule) => {
  if (isPrint(rule)) {
    acc.printRules += 1
    acc.withDisplay += countDisplay(rule.cssRules)
  } else if (rule.cssRules) {
    const inner = scan(rule.cssRules)
    acc.printRules += inner.printRules
    acc.withDisplay += inner.withDisplay
  }

  return acc
}, { printRules: 0, withDisplay: 0 })

export async function assert() {
  await ready()
  const total = { printRules: 0, withDisplay: 0 }
  for (const sheet of document.styleSheets) {
    let rules
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }

    const found = scan(rules)
    total.printRules += found.printRules
    total.withDisplay += found.withDisplay
  }

  return {
    pass: total.withDisplay > 0,
    details: total.withDisplay > 0 ?
      `${total.withDisplay} declaration(s) of display in @media print rules: the default build can hide or show an element in print.` :
      `${total.printRules} @media print rules with display in the default build: no class can hide or show an element in print.`
  }
}
