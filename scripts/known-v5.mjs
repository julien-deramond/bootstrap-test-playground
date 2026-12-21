// Differences between Bootstrap 5.3 and configs/v5/ that `npm run check-v5`
// knows about. A key is `token <v5 property> <scheme>` or `<probe>.<property>
// <scheme>` (`light` or `dark`), and `reason` says why Bootstrap v6 can't be
// configured to match: an upstream token request would close it, never an
// allowlist entry without one.
//
// The check fails on a difference that isn't listed, and on an entry that no
// longer differs (remove it).
const OUTLINE = 'v5 writes an outline button in the theme color in both modes, which is 2.1:1 to 3.4:1 on its dark surface; the config uses the lighter text-emphasis color in dark mode, because v6 reads the same `fg` for outline buttons, subtle badges and links, and contrast checks fail it'

export default {
  ...Object.fromEntries(['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'dark']
    .map(theme => [`btn-outline-${theme}.color dark`, OUTLINE]))
}
