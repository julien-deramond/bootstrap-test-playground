// pages/compositions.html: a popover's content can't be a form in HTML, because
// the sanitizer strips form controls from a string. The cases that need one name
// a hidden element with `data-pg-popover-content`, and it is passed as an
// Element, with `html: true`, which is what makes Popover append it.
//
// The shared setup (src/js/examples.js) creates every popover without options
// once Bootstrap has loaded, whatever order the scripts run in. So the popover
// is rebuilt with its content on the first click, before its own handler runs
// (a capture listener on the document runs first).

const rebuilt = new WeakSet()

document.addEventListener('click', event => {
  const trigger = event.target.closest?.('[data-pg-popover-content]')
  const content = trigger && document.querySelector(trigger.dataset.pgPopoverContent)
  if (!content || rebuilt.has(trigger)) {
    return
  }

  rebuilt.add(trigger)
  const { Popover } = window.bootstrap
  Popover.getInstance(trigger)?.dispose()
  new Popover(trigger, { content, html: true })
}, true)
