// The playground's own demo wiring, on top of the docs' snippets.js
// (src/js/generated/snippets.js, which src/js/main.js runs first). Only what the
// docs don't do lives here. Everything is opt-in and guarded, so pages without
// these elements are unaffected.

// Buttons that show a toast by id. scripts/lib/kitchen-sink.mjs reads this map
// too, to bring along toasts that the docs write outside their example.
export const liveToasts = {
  liveToastBtn: 'liveToast',
  dialogToastBtn: 'dialogToast'
}

export function initExamples({ Toast }) {
  // snippets.js wires the demos by id. A reproduction's dark copy
  // (src/js/reproduction.js) has the same ids with `-dark` added, which it
  // doesn't know about.
  wireDarkCopyDemos(id => document.getElementById(`${id}-dark`), Toast)

  // Indeterminate checkboxes on the playground's own pages. snippets.js only
  // sets those in a docs example (`.bd-example-indeterminate`).
  for (const checkbox of document.querySelectorAll('[type="checkbox"][id*="Indeterminate"]')) {
    checkbox.indeterminate = true
  }

  // Empty links don't jump to the top of the page, on every page and for links
  // added later too. snippets.js only covers the docs content (`.bd-content`).
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#"]')) {
      event.preventDefault()
    }
  })

  // Demo forms never submit.
  for (const form of document.querySelectorAll('form:not([action])')) {
    form.addEventListener('submit', event => event.preventDefault())
  }
}

// Runs `callback` with the elements the kitchen sink brought into an example
// frame from elsewhere in the docs page (`data-playground-attached`, see
// scripts/lib/kitchen-sink.mjs) moved right after that frame, where they are
// on the docs site, so snippets.js doesn't take them for part of the example:
// it shows every toast in a `.bd-example` at load, but the live toast only
// opens from its button. Then puts them back.
export function outsideExampleFrames(callback) {
  const moved = [...document.querySelectorAll('.bd-example [data-playground-attached]')].map(element => {
    const place = [element.parentNode, element.nextSibling]
    element.closest('.bd-example').after(element)
    return [element, ...place]
  })

  try {
    callback()
  } finally {
    for (const [element, parent, next] of moved) {
      if (next) {
        next.before(element)
      } else {
        parent.append(element)
      }
    }
  }
}

// The demos of snippets.js that find their elements by id, for the dark copy.
function wireDarkCopyDemos(byId, Toast) {
  for (const [triggerId, toastId] of Object.entries(liveToasts)) {
    const trigger = byId(triggerId)
    const toast = byId(toastId)
    if (trigger && toast) {
      trigger.addEventListener('click', () => Toast.getOrCreateInstance(toast).show())
    }
  }

  const toastPlacement = byId('toastPlacement')
  const toastPlacementSelect = byId('selectToastPlacement')
  if (toastPlacement && toastPlacementSelect) {
    const originalClass = toastPlacement.className
    toastPlacementSelect.addEventListener('change', () => {
      toastPlacement.className = `${originalClass} ${toastPlacementSelect.value}`
    })
  }

  // Live alert
  const alertPlaceholder = byId('liveAlertPlaceholder')
  const alertTrigger = byId('liveAlertBtn')
  if (alertPlaceholder && alertTrigger) {
    alertTrigger.addEventListener('click', () => {
      const wrapper = document.createElement('div')
      wrapper.innerHTML = [
        '<div class="alert theme-success" role="alert">',
        '  <p>Nice, you triggered this alert message!</p>',
        '  <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close"></button>',
        '</div>'
      ].join('')
      alertPlaceholder.append(wrapper)
    })
  }

  // Accordion expand / collapse all
  const accordion = byId('accordionExpandCollapse')
  const toggleAll = byId('btnAccordionToggleAll')
  if (accordion && toggleAll) {
    toggleAll.addEventListener('click', () => {
      const expand = toggleAll.getAttribute('aria-expanded') !== 'true'
      for (const item of accordion.querySelectorAll('.accordion-item')) {
        if (expand) {
          item.removeAttribute('name')
          item.open = true
        } else {
          item.open = false
          item.setAttribute('name', 'accordionExpandCollapse-dark')
        }
      }

      toggleAll.setAttribute('aria-expanded', String(expand))
      toggleAll.textContent = expand ? 'Collapse all' : 'Expand all'
    })
  }
}
