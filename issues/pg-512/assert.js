// Fixed when the menu Combobox turns into a listbox has an accessible name:
// an aria-label, or an aria-labelledby that points to an element with text.
export async function assert() {
  const root = document.querySelector('[data-playground-repro]')
  const toggle = root.querySelector('[data-bs-toggle="combobox"]')
  toggle.click()

  let listbox
  for (let i = 0; i < 30 && !listbox; i++) {
    await new Promise(resolve => setTimeout(resolve, 100))
    listbox = root.querySelector('[role="listbox"]')
  }

  if (!listbox) {
    return { pass: null, details: 'no role="listbox" element once the combobox is open: can\'t tell' }
  }

  const label = listbox.getAttribute('aria-label')?.trim()
  const named = (listbox.getAttribute('aria-labelledby') || '')
    .split(/\s+/)
    .map(id => document.getElementById(id)?.textContent.trim())
    .filter(Boolean)
    .join(' ')
  const name = label || named

  return {
    pass: Boolean(name),
    details: name ?
      `the listbox is named "${name}"` :
      `the listbox has no accessible name (aria-label: ${listbox.getAttribute('aria-label')}, aria-labelledby: ${listbox.getAttribute('aria-labelledby')})`
  }
}
