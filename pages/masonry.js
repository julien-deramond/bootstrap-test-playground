// Adapted from Bootstrap's "masonry" example. Masonry isn't part of Bootstrap
// and comes from a CDN, so the page loads it only when asked: `?masonry=1`.
// Without it the cards sit in Bootstrap's grid alone, which is the other half of
// the example (and keeps the console crawl and the screenshots offline).
const params = new URLSearchParams(location.search)

const toggle = document.querySelector('[data-masonry-toggle]')
if (toggle) {
  const on = params.has('masonry') && params.get('masonry') !== '0'
  toggle.checked = on
  toggle.addEventListener('change', () => {
    const next = new URL(location.href)
    if (toggle.checked) {
      next.searchParams.set('masonry', '1')
    } else {
      next.searchParams.delete('masonry')
    }

    location.assign(next)
  })

  if (on) {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/masonry-layout@4.2.2/dist/masonry.pkgd.min.js'
    script.integrity = 'sha384-GNFwBvfVxBkLMJpYMOABq3c+d3KnQxudP/mGPkzpZSTYykLBNsZEnG2D9G/X/+7D'
    script.crossOrigin = 'anonymous'
    script.async = true
    document.head.append(script)
  }
}
