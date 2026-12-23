const info = document.getElementById('info');
const infoButton = document.getElementById('info-button');
const infoText = document.getElementById('info-text');
let closing;

function showInfo(open) {
  clearTimeout(closing);
  infoText.hidden = !open;
  infoButton.setAttribute('aria-expanded', String(open));
}

info.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') showInfo(true);
});
// The wait lets the mouse cross the download button on its way to the link.
info.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') closing = setTimeout(showInfo, 300, false);
});
// A mouse has already opened it by hovering, so a click must not close it.
infoButton.addEventListener('click', (event) => showInfo(event.pointerType === 'mouse' || infoText.hidden));
info.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !info.contains(event.relatedTarget)) showInfo(false);
});
document.addEventListener('pointerdown', (event) => {
  if (!info.contains(event.target)) showInfo(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') showInfo(false);
});
