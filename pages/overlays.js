// pages/overlays.html: the buttons that stack one overlay on another. The data
// API swaps a dialog for another one (`data-bs-toggle="dialog"` from inside an
// open dialog closes the first), so a stack is opened from JavaScript with
// show(), the way an application does it.
//   data-pg-open="dialog|drawer" data-pg-target="#id"  opens that overlay on top
//     (the first overlay of each case uses the data API, so the a11y scan opens it)
//   data-pg-toast="#id"                                 shows that toast
// `data-pg-probe` marks a control the smoke test clicks to check it is on top.

document.addEventListener('click', event => {
  const { bootstrap } = window
  const opener = event.target.closest?.('[data-pg-open]')
  if (opener) {
    const Component = opener.dataset.pgOpen === 'drawer' ? bootstrap.Drawer : bootstrap.Dialog
    Component.getOrCreateInstance(document.querySelector(opener.dataset.pgTarget)).show(opener)
    return
  }

  const toast = event.target.closest?.('[data-pg-toast]')
  if (toast) {
    bootstrap.Toast.getOrCreateInstance(document.querySelector(toast.dataset.pgToast)).show()
    return
  }

  if (event.target.closest?.('[data-pg-probe]')) {
    event.target.closest('[data-pg-probe]').dataset.pgProbed = 'true'
  }
})
