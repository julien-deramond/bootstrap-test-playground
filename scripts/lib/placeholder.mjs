// Mirrors site/src/libs/placeholder.ts
export function renderPlaceholder(attributes) {
  const options = {
    background: 'var(--bs-bg-2)',
    color: 'var(--bs-fg-4)',
    height: '180',
    title: 'Placeholder',
    width: '100%',
    ...attributes
  }
  options.text ??= `${options.width}x${options.height}`

  const showText = options.text !== false
  const showTitle = options.title !== false
  const label = [showTitle && options.title, showText && options.text].filter(Boolean).join(': ')
  const props = {
    'aria-hidden': label ? undefined : 'true',
    'aria-label': label || undefined,
    class: ['bd-placeholder-img', options.class].filter(Boolean).join(' '),
    height: options.height,
    preserveAspectRatio: 'xMidYMid slice',
    role: label ? 'img' : undefined,
    width: options.width,
    xmlns: 'http://www.w3.org/2000/svg'
  }

  const attrs = Object.entries(props).filter(([, value]) => value !== undefined).map(([key, value]) => ` ${key}="${value}"`).join('')
  return `<svg${attrs}>${showTitle ? `<title>${options.title}</title>` : ''}<rect width="100%" height="100%" fill="${options.background}" />${showText ? `<text x="50%" y="50%" fill="${options.color}" dy=".3em">${options.text}</text>` : ''}</svg>`
}
