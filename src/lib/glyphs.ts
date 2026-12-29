// Small neutral pictures of what a puzzle looks like, one per family (24x24, line style, currentColor).
// Same drawings as the site's neutral glyphs (box, slider, text, click, audio) plus rotate, hold and puzzle.
// Fixed markup written here, never page input.
export const GLYPHS = {
  box: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12l2 2 4-4"/>',
  slider: '<rect x="3" y="9" width="18" height="6" rx="3"/><circle cx="8" cy="12" r="1.6"/><path d="M13 12h5"/>',
  text: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  click: '<path d="M9 4l11 6-5 1.5L13 17z"/><path d="M4 4l1.5 1.5M4 9h2M9 4v2"/>',
  audio: '<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>',
  hold: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
  puzzle: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
} as const;
export type GlyphName = keyof typeof GLYPHS;
