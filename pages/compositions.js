// pages/compositions.html: a popover's content can't be a form in HTML, because
// the sanitizer strips form controls from a string. The cases that need one name
// a hidden element with `data-pg-popover-content`, and it is passed as an
// Element before the popover first shows.

const { bootstrap } = window

function initPopovers() {
  for (const trigger of document.querySelectorAll('[data-pg-popover-content]')) {
    const content = document.querySelector(trigger.dataset.pgPopoverContent)
    if (content) {
      bootstrap.Popover.getOrCreateInstance(trigger, { content })
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPopovers)
} else {
  initPopovers()
}
