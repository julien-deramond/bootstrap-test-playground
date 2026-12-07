// Fixed when every visible child of a combobox's `role="listbox"` (looking
// through role-less wrappers) has the role
// `option` or `group`, or is hidden from assistive technologies (`role="none"`,
// `role="presentation"` or `aria-hidden="true"`): the rule behind axe's
// `aria-required-children`, so any fix passes (a wrapper around the options, a
// search field moved out of the listbox, dividers hidden). Checked on the
// search menu and on the Checked icon menu, which has a divider, then on the
// search menu again after a search that matches nothing, which shows the
// "No results found" message. Today the search menu fails with `input` and
// the divider menu with `hr`.
const ready = () => new Promise(resolve => {
  const check = () => (document.readyState === 'complete' ? resolve() : setTimeout(check, 50))
  check()
})

const allowed = new Set(['option', 'group'])
const hiddenRoles = new Set(['none', 'presentation'])

const isHidden = element => {
  const style = getComputedStyle(element)
  return style.display === 'none' || style.visibility === 'hidden'
}

const isIgnored = element => {
  if (element.closest('[aria-hidden="true"]')) {
    return true
  }

  return hiddenRoles.has(element.getAttribute('role'))
}

// A generic wrapper (a `div` or `span` with no role) is transparent to
// assistive technologies, so the rule looks through it at what it holds.
const owned = element => [...element.children].flatMap(child => {
  const generic = !child.hasAttribute('role') && ['div', 'span'].includes(child.localName)
  return generic && child.children.length > 0 ? owned(child) : [child]
})

// The visible descendants of the listbox that a listbox can't own.
const disallowedChildren = listbox => owned(listbox)
  .filter(child => !isHidden(child) && !isIgnored(child) && !allowed.has(child.getAttribute('role')))
  .map(child => {
    const role = child.getAttribute('role')
    const className = child.className ? `.${String(child.className).trim().split(/\s+/).join('.')}` : ''
    return `${child.localName}${className}${role ? `[role=${role}]` : ''}`
  })

const settle = () => new Promise(resolve => {
  requestAnimationFrame(() => setTimeout(resolve, 50))
})

export async function assert() {
  await ready()
  const { Combobox } = window.bootstrap

  const cases = [
    { name: 'search menu', toggle: document.querySelector('[aria-controls="comboboxButtonCountries"]'), search: false },
    { name: 'search menu, no result', toggle: document.querySelector('[aria-controls="comboboxButtonCountries"]'), search: true },
    { name: 'Checked icon menu', toggle: document.querySelector('#comboboxStatus')?.closest('.combobox'), search: false }
  ]

  const results = []
  for (const { name, toggle, search } of cases) {
    if (!toggle) {
      results.push({ name, bad: ['toggle not found'] })
      continue
    }

    const instance = Combobox.getOrCreateInstance(toggle)
    instance.show()
    await settle()
    const menu = toggle.closest('[data-playground-repro]').querySelector('.menu')
    if (search) {
      const field = menu.querySelector('input')
      field.value = 'zzzz'
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

    const listbox = menu.matches('[role="listbox"]') ? menu : menu.querySelector('[role="listbox"]')
    results.push({ name, bad: listbox ? disallowedChildren(listbox) : ['no element with role=listbox'] })
    instance.hide()
    await settle()
  }

  const failing = results.filter(result => result.bad.length > 0)
  return {
    pass: failing.length === 0,
    details: failing.length ?
      failing.map(result => `${result.name}: listbox children that are not options or groups: ${result.bad.join(', ')}`).join('; ') :
      'Every visible child of each listbox is an option, a group or hidden from assistive technologies.'
  }
}
