// pages/placement.html: every tooltip, popover and menu takes its placement
// from the URL, so a test (or a person) pins it without clicking:
//   ?placement=top|right|bottom|left&align=start|end
// A menu takes the side plus its alignment (`bottom-start`, `left-end`), a
// tooltip and a popover the side alone. This module runs before the
// playground's entry, which creates the tooltips and popovers from their
// attributes.

const SIDES = ['top', 'right', 'bottom', 'left']
const ALIGNS = ['start', 'end']

const params = new URLSearchParams(location.search)
const side = SIDES.includes(params.get('placement')) ? params.get('placement') : 'bottom'
const align = ALIGNS.includes(params.get('align')) ? params.get('align') : 'start'

for (const trigger of document.querySelectorAll('[data-pg-kind]')) {
  trigger.dataset.bsPlacement = trigger.dataset.pgKind === 'menu' ? `${side}-${align}` : side
}

document.documentElement.dataset.placement = side
document.documentElement.dataset.align = align
