// Preview-only: reload after source changes and keep commerce actions inside the prototype.
const updates = new EventSource('/__preview/events');
updates.addEventListener('reload', () => location.reload());

function showCommerceNote(event) {
  const link = event.target.closest('a[href]');
  if (!link) return;
  const url = new URL(link.href, location.href);
  if (!/^\/(cart|checkout)(\/|$)/.test(url.pathname)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const dialog = document.querySelector('#preview-commerce-note');
  if (!dialog.open) dialog.showModal();
}
document.addEventListener('click', showCommerceNote, true);
document.addEventListener('submit', event => {
  event.preventDefault();
  const dialog = document.querySelector('#preview-commerce-note');
  if (!dialog.open) dialog.showModal();
}, true);
document.addEventListener('keydown', event => {
  if (event.altKey && event.key.toLowerCase() === 'p') location.href = '/__preview/';
});
