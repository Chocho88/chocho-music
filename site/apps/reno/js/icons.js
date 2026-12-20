// One icon family: 24 grid, 2px stroke, round caps and joins, drawn in the text colour.
// Icons that point already point the way Hebrew reads (leftwards); playback icons are not mirrored.
const PATHS = {
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  out: '<path d="M7 16.5V7h9.5M7 7l10 10"/>',
  to: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next: '<path d="M14 6l-6 6 6 6"/>',
  prev: '<path d="M10 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8.5 6v12l9.5-6z" fill="currentColor"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  stop: '<path d="M7.5 7.5h9v9h-9z" fill="currentColor"/>',
  undo: '<path d="M20 9.5h-9.5a5.5 5.5 0 0 0 0 11H14M16 5.5l4 4-4 4"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h9"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M19.5 19.5L15 15"/>',
  help: '<path d="M8.8 9.3a3.2 3.2 0 1 1 5 2.6c-1 .7-1.8 1.3-1.8 2.6M12 18v.3"/>',
  shot: '<path d="M4 8.5h3.2L8.8 6h6.4l1.6 2.5H20V19H4z"/><circle cx="12" cy="13.5" r="3.3"/>',
  send: '<path d="M20 4L4 10.8l6.2 2.6L12.8 20zM10.2 13.4L20 4"/>',
  fit: '<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5M5 19.5h14"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  warn: '<path d="M12 6v7.5M12 17.5v.3"/>',
  fail: '<path d="M7 7l10 10M17 7L7 17"/>',
  morning: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v5M9.5 6.5L12 4l2.5 2.5"/>',
  noon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  sunset: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 9V4M9.5 6.5L12 9l2.5-2.5"/>',
  night: '<path d="M19 14.6A8 8 0 0 1 9.4 5a7.2 7.2 0 1 0 9.6 9.6z"/>',
};
export const icon = (name, size = 16) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
// fills every element that carries data-icon="name" (and an optional data-size), so static markup draws from the same family
export const drawIcons = (root = document) => root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon, +el.dataset.size || 16); el.removeAttribute('data-icon'); });
