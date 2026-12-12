// Fixed when each button of the cheatsheet example, written with the v5
// variant names (`btn-solid theme-link`, `theme-outline-dark`,
// `theme-outline-light`), renders like its corrected twin: v6 doesn't define
// those themes, so the upstream buttons fall back to a plain `btn-solid`.
const look = button => {
  const style = getComputedStyle(button)
  return [style.backgroundColor, style.borderTopColor, style.color].join(' | ')
}

export function assert() {
  const pairs = ['link', 'dark', 'light'].map(name => ({
    name,
    upstream: document.querySelector(`[data-pair="${name}"][data-case="upstream"]`),
    fixed: document.querySelector(`[data-pair="${name}"][data-case="fixed"]`)
  }))
  if (pairs.some(({ upstream, fixed }) => !upstream || !fixed)) {return { pass: null, details: 'buttons not found' }}

  const results = pairs.map(({ name, upstream, fixed }) => ({ name, same: look(upstream) === look(fixed), upstream: look(upstream) }))
  return {
    pass: results.every(({ same }) => same),
    details: results.map(({ name, same, upstream }) => `${name}: ${same ? 'as the corrected button' : `differs (${upstream})`}`).join('; ')
  }
}
