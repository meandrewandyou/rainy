// Shared by the sample pages: remembers what was clicked, and closes the banner like a real one would.
window.clicks = [];
document.addEventListener('click', (event) => {
  const button = event.target.closest?.('[data-click]');
  if (!button) return;
  window.clicks.push(button.dataset.click);
  const next = button.dataset.open;
  if (next) document.getElementById(next).hidden = false;
  if (button.dataset.closes !== undefined) {
    document.getElementById(button.dataset.closes)?.remove();
    document.documentElement.style.overflow = '';
  }
});
