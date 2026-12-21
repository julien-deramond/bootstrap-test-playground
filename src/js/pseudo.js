// `?pseudo=ar` pseudo-localizes the kitchen sink: every Latin word in a
// `.bd-example` becomes an Arabic placeholder word of about the same length,
// so each example shows Arabic text. Digits, punctuation and whitespace stay,
// so badges, pagination and counters can still be compared. Code (`code`,
// `pre`, `kbd`, `samp`), scripts, styles, SVG, text areas and the playground's
// own UI (`data-playground-chrome`) keep their text.
//
// Each changed `.bd-example` gets `lang="ar"`, but not `dir`: the toolbar's
// direction stays in charge, so `?pseudo=ar` alone shows Arabic text in an LTR
// layout and `?pseudo=ar&dir=rtl` the full RTL view.
//
// It runs before Bootstrap's JavaScript, so components that measure their
// text see the Arabic one. Text that JavaScript writes later (the
// datepicker's month names, generated toasts) stays as it is. Words are
// picked by position, never at random, so `?freeze` screenshots are stable.
// Another value than `ar` does nothing. A view flag, never saved.

// Arabic lorem ipsum, the transliteration typesetters use.
const ARABIC_WORDS = [
  'و', 'في', 'من', 'أد', 'ات', 'دو', 'سيت', 'سيد', 'أكس', 'يوت', 'أيا', 'أميت', 'انيم', 'نيسي', 'لوريم', 'دولار',
  'ماجنا', 'مينيم', 'كيواس', 'أكسير', 'ايبسوم', 'أدايبا', 'لابوري', 'فينايم', 'يسكينج', 'أليايت', 'تيمبور', 'أليكيوا',
  'نوستريد', 'سيتاشن', 'أيوسمود', 'يللأمكو', 'لابورأس', 'أليكيوب', 'كوممودو', 'كونسيكيوات', 'كونسيكتيتور'
]

// The words by length, and the longest length there is.
const BY_LENGTH = []
for (const word of ARABIC_WORDS) {
  (BY_LENGTH[word.length] ??= []).push(word)
}

const SKIP = 'code, pre, kbd, samp, script, style, svg, textarea, [data-playground-chrome]'
const ATTRIBUTES = ['placeholder', 'title', 'data-bs-title', 'data-bs-content', 'aria-label']
const LATIN_WORD = /\p{Script=Latin}+/gu
// Tags and character references in a `data-bs-html` tooltip or popover.
const MARKUP = /(<[^>]*>|&[#\w]+;)/

export function initPseudo(params = new URLSearchParams(location.search)) {
  if (params.get('pseudo') !== 'ar') {
    return
  }

  let position = 0
  const arabic = latin => {
    let length = Math.min(latin.length, BY_LENGTH.length - 1)
    while (!BY_LENGTH[length]) {
      length--
    }

    const words = BY_LENGTH[length]
    return words[position++ % words.length]
  }

  const replace = text => text.replace(LATIN_WORD, arabic)
  const replaceMarkup = text => text.split(MARKUP).map((part, index) => (index % 2 ? part : replace(part))).join('')

  for (const example of document.querySelectorAll('.bd-example')) {
    let changed = false
    const walker = document.createTreeWalker(example, NodeFilter.SHOW_TEXT, {
      acceptNode: node => (node.data.trim() && !node.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    })
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = replace(node.data)
      if (text !== node.data) {
        node.data = text
        changed = true
      }
    }

    for (const element of example.querySelectorAll(ATTRIBUTES.map(name => `[${name}]`).join(', '))) {
      if (element.closest(SKIP)) {
        continue
      }

      for (const name of ATTRIBUTES) {
        const value = element.getAttribute(name)
        const text = value && replaceMarkup(value)
        if (text && text !== value) {
          element.setAttribute(name, text)
          changed = true
        }
      }
    }

    if (changed) {
      example.setAttribute('lang', 'ar')
    }
  }
}
