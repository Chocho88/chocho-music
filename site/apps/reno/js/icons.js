// One icon family: 24 grid, 2px stroke, round caps and joins, drawn in the text colour.
// Directional icons already point the way Hebrew reads (leftwards).
const PATHS = {
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  out: '<path d="M7 16.5V7h9.5M7 7l10 10"/>',
  to: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8.5 6v12l9.5-6z" fill="currentColor"/>',
  fit: '<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5M5 19.5h14"/>',
  ask: '<path d="M5 5.5h14v10.5h-7.5L7.5 19.5V16H5z"/>',
};
export const icon = (name, size = 16) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
