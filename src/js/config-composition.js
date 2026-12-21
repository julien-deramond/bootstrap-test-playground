// What a `config` value means: `?config=square+dark-first` is a base config,
// `square`, which brings its compiled main.scss and its tokens.css, then layers,
// here `dark-first`, which bring only their tokens.css, in order. A later layer
// wins over an earlier one and over the base.
//
// Only a tokens-only config can be a layer (its main.scss is the default's, see
// isTokensOnly() in scripts/lib/configs.mjs): a layer's Sass options would need
// its own main.scss. A base that changes the custom property prefix, like
// `prefix-x`, takes no layer: every stylesheet is prefixed on its own, so a
// layer's tokens would come out as `--bs-*` while the base reads `--x-*`.
//
// No DOM and no virtual module here, so the toolbar, the home, compare and
// matrix pages, scripts/matrix.mjs and the unit tests all read a value the
// same way.

export const WORKING = 'working'

// `+` separates the parts. URLSearchParams decodes a literal `+` as a space,
// so `square+dark-first`, `square%2Bdark-first` and `square dark-first` are
// the same value. Commas stay free for lists of configs, like matrix.html's
// `configs=default,square+dark-first`.
export const splitConfig = value => String(value ?? '').split(/[\s+]+/).filter(Boolean)

const DEFAULT_PREFIX = 'bs-'

// `{ base, layers, dropped, value }`: `base` is a config name or `working`,
// `layers` the names applied on top of it, `dropped` the parts left out, each
// `{ name, reason }`, and `value` the normalized composition, like
// `square+dark-first`. `configs` is the list of virtual:playground-configs,
// or listConfigs() in Node: `{ name, tokensOnly, prefix }`.
export function parseConfig(value, configs) {
  const named = name => configs.find(config => config.name === name)
  const [first, ...rest] = splitConfig(value)
  const dropped = []
  let base = WORKING
  if (first !== undefined && first !== WORKING) {
    if (named(first)) {
      base = first
    } else {
      dropped.push({ name: first, reason: 'no config has this name' })
    }
  }

  const prefix = named(base)?.prefix ?? DEFAULT_PREFIX
  const layers = []
  for (const name of rest) {
    const config = named(name)
    let reason
    if (name === base || layers.includes(name)) {
      reason = 'it is already in the composition'
    } else if (name === WORKING) {
      reason = 'the working copy can only be the base, the first name'
    } else if (!config) {
      reason = 'no config has this name'
    } else if (!config.tokensOnly) {
      reason = 'it is not tokens-only: its Sass options need its own main.scss, so it can only be the base, the first name'
    } else if (prefix !== DEFAULT_PREFIX) {
      reason = `\`${base}\` changes the custom property prefix, so this layer's --bs-* tokens wouldn't reach it`
    }

    if (reason) {
      dropped.push({ name, reason })
    } else {
      layers.push(name)
    }
  }

  return {
    base, layers, dropped, value: [base, ...layers].join('+')
  }
}

// The value for a base and its layers. A layer the base can't take is left
// out by parseConfig() when the value is read, so this only joins them.
export const joinConfig = (base, layers = []) => [base || WORKING, ...layers].join('+')

// How the toolbar's pill and the pages show a composition: `square + dark-first`.
export const describeConfig = ({ base, layers }, workingLabel = WORKING) =>
  [base === WORKING ? workingLabel : base, ...layers].join(' + ')
