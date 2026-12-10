// Fixed when the datepicker's text input has no `aria-expanded` (the `textbox`
// role doesn't support it) or is a `combobox` (the APG combobox date picker
// pattern), open and closed. Bootstrap sets `aria-haspopup`, `aria-expanded`
// and `aria-controls` on the input today.
const state = input => `role=${input.getAttribute('role') ?? '(none)'}, aria-expanded=${input.getAttribute('aria-expanded') ?? '(none)'}`
const allowed = input => input.getAttribute('role') === 'combobox' || !input.hasAttribute('aria-expanded')

const after = (input, type, action) => new Promise(resolve => {
  const timer = setTimeout(resolve, 3000)
  input.addEventListener(`${type}.bs.datepicker`, () => {
    clearTimeout(timer)
    resolve()
  }, { once: true })
  action()
})

export async function assert() {
  const input = document.querySelector('#repro input[data-bs-toggle="datepicker"]')
  if (!input || !window.bootstrap?.Datepicker) {
    return { pass: null, details: 'the datepicker input or Bootstrap is missing' }
  }

  const datepicker = window.bootstrap.Datepicker.getOrCreateInstance(input)

  await after(input, 'shown', () => datepicker.show())
  const open = state(input)
  const openAllowed = allowed(input)

  await after(input, 'hidden', () => datepicker.hide())
  const closed = state(input)

  const pass = openAllowed && allowed(input)
  return {
    pass,
    details: `open: ${open}; closed: ${closed}${pass ? '' : '. aria-expanded is not supported by the textbox role'}`
  }
}
