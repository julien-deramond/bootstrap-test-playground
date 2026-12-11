// Adapted from Bootstrap's "drawer-navbar" example: the button of the navbar
// slides its links in from the side, below lg.
document.querySelector('#navbarSideCollapse').addEventListener('click', () => {
  document.querySelector('.drawer-collapse').classList.toggle('open')
})
