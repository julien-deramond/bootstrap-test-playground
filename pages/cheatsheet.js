// pages/cheatsheet.html: the page-specific wiring of Bootstrap's cheatsheet
// example (site/src/assets/examples/cheatsheet/cheatsheet.js). src/js/main.js
// already sets up the tooltips and popovers, and keeps `href="#"` links and
// demo forms from navigating, so only two things are left here: the toasts
// are shown and stay shown, and the table of contents marks the section in the
// URL's hash, opening its group and closing the one open before.
//
// Bootstrap comes from `window.bootstrap`, never from an import, so the page
// uses whichever build the toolbar picked (`?js=dist`). main.js sets it after
// a dynamic import, then dispatches DOMContentLoaded again if it already fired.

function setActiveItem() {
  const { hash } = window.location
  if (hash === '') {
    return
  }

  // Compared as strings, so a hash typed in the address bar never reaches a selector.
  const link = [...document.querySelectorAll('.bd-aside a')].find(anchor => anchor.getAttribute('href') === hash)
  if (!link) {
    return
  }

  const active = document.querySelector('.bd-aside .active')
  const toggle = link.closest('ul').previousElementSibling

  link.classList.add('active')
  if (toggle.getAttribute('aria-expanded') === 'false') {
    toggle.click()
  }

  if (!active || active === link) {
    return
  }

  active.classList.remove('active')
  const expanded = active.closest('ul').previousElementSibling
  if (expanded !== toggle) {
    expanded.click()
  }
}

let ready = false
function init() {
  const { bootstrap } = window
  if (ready || !bootstrap) {
    return
  }

  ready = true
  for (const toast of document.querySelectorAll('.bd-cheatsheet .toast')) {
    bootstrap.Toast.getOrCreateInstance(toast, { autohide: false }).show()
  }

  setActiveItem()
  window.addEventListener('hashchange', setActiveItem)
}

document.addEventListener('DOMContentLoaded', init)
init()
