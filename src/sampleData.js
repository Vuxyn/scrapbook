// Page schema
// {
//   background: { type: 'solid'|'swirl'|'dots'|'lines'|'grid', color, accent },
//   stitch: true,                       // dashed thread line (nice on covers)
//   elements: [
//     { type: 'photo',   src, x, y, w, ratio, rotate, frame: 'plain'|'polaroid'|'scallop'|'circle'|'rounded', frameColor, caption },
//     { type: 'sticker', emoji | src, x, y, size, rotate },
//     { type: 'tape',    x, y, w, h, rotate, color, pattern: 'stripes'|'dots' },
//     { type: 'clip',    x, y, w, rotate, color },
//     { type: 'text',    text, x, y, size, rotate, color, weight, font, align },
//   ],
// }
// x, y = centre as a fraction of the page · w, size = fraction of page width · rotate in degrees.
// A photo without `src` (or one that fails to load) shows a soft placeholder.
// Pages: [front cover, inside cover, p1, p2, …, inside back cover].

const sage = { type: 'swirl', color: '#8fa680', accent: 'rgba(255,255,255,.55)' };
const cream = { type: 'lines', color: '#f8f1e2', accent: 'rgba(160,135,100,.28)' };

export const samplePages = [
  // 0 — front cover
  {
    background: { type: 'solid', color: '#c7986a' },
    stitch: true,
    elements: [
      { type: 'tape', x: 0.5, y: 0.08, w: 0.34, rotate: -2, color: '#f4c6d4', pattern: 'stripes' },
      { type: 'text', text: 'Flowers', x: 0.5, y: 0.38, size: 0.2, rotate: -4, color: '#fff7e8', weight: 700 },
      { type: 'text', text: 'a little book of spring', x: 0.5, y: 0.52, size: 0.07, rotate: -4, color: '#fff7e8' },
      { type: 'sticker', emoji: '🌷', x: 0.22, y: 0.79, size: 0.22, rotate: -12 },
      { type: 'sticker', emoji: '🌸', x: 0.74, y: 0.76, size: 0.26, rotate: 10 },
      { type: 'sticker', emoji: '🦋', x: 0.8, y: 0.2, size: 0.14, rotate: 18 },
    ],
  },
  // 1 — inside front cover
  {
    background: cream,
    elements: [
      { type: 'text', text: 'this book belongs to\nsomeone who loves\nthe small things', x: 0.5, y: 0.36, size: 0.08, rotate: -3 },
      { type: 'sticker', emoji: '🐞', x: 0.7, y: 0.62, size: 0.12, rotate: 25 },
      { type: 'tape', x: 0.5, y: 0.82, w: 0.3, rotate: 3, color: '#cfe0c4', pattern: 'dots' },
    ],
  },
  // 2 — collage of polaroids
  {
    background: sage,
    elements: [
      { type: 'photo', x: 0.3, y: 0.3, w: 0.36, ratio: 0.9, rotate: -5, frame: 'polaroid', caption: 'paris, 10/18' },
      { type: 'photo', x: 0.7, y: 0.27, w: 0.3, ratio: 0.85, rotate: 4, frame: 'polaroid' },
      { type: 'photo', x: 0.5, y: 0.66, w: 0.55, ratio: 1.25, rotate: -2, frame: 'plain' },
      { type: 'clip', x: 0.3, y: 0.15, w: 0.1, rotate: -5 },
      { type: 'sticker', emoji: '🌸', x: 0.84, y: 0.9, size: 0.22, rotate: 15 },
      { type: 'sticker', emoji: '🧁', x: 0.14, y: 0.9, size: 0.16, rotate: -10 },
    ],
  },
  // 3 — scalloped frames
  {
    background: sage,
    elements: [
      { type: 'photo', x: 0.5, y: 0.3, w: 0.55, ratio: 1.1, rotate: 2, frame: 'scallop', frameColor: '#c4b1ec' },
      { type: 'photo', x: 0.3, y: 0.7, w: 0.4, ratio: 1, rotate: -4, frame: 'scallop', frameColor: '#e9a6c1' },
      { type: 'photo', x: 0.76, y: 0.74, w: 0.22, frame: 'circle' },
      { type: 'sticker', emoji: '🦋', x: 0.86, y: 0.5, size: 0.14, rotate: 20 },
      { type: 'sticker', emoji: '🌼', x: 0.12, y: 0.1, size: 0.18, rotate: -15 },
    ],
  },
  // 4 — handwritten note
  {
    background: { type: 'dots', color: '#f6dfe6', accent: 'rgba(255,255,255,.75)' },
    elements: [
      { type: 'photo', x: 0.5, y: 0.34, w: 0.62, ratio: 1.3, rotate: -3, frame: 'rounded' },
      { type: 'tape', x: 0.5, y: 0.14, w: 0.26, rotate: -3, color: '#c4b1ec' },
      { type: 'text', text: 'everything blooms\nin its own time', x: 0.5, y: 0.7, size: 0.085, rotate: -2, color: '#7a4a5e' },
      { type: 'sticker', emoji: '🌺', x: 0.8, y: 0.88, size: 0.2, rotate: 12 },
    ],
  },
  // 5
  {
    background: cream,
    elements: [
      { type: 'photo', x: 0.34, y: 0.3, w: 0.42, ratio: 0.8, rotate: 3, frame: 'polaroid', caption: 'sunday' },
      { type: 'photo', x: 0.7, y: 0.56, w: 0.4, ratio: 0.8, rotate: -4, frame: 'polaroid', caption: 'tulips' },
      { type: 'sticker', emoji: '🌷', x: 0.2, y: 0.78, size: 0.2, rotate: -8 },
    ],
  },
  // 6
  {
    background: sage,
    elements: [
      { type: 'photo', x: 0.5, y: 0.5, w: 0.7, ratio: 0.8, rotate: 1, frame: 'scallop', frameColor: '#f1c0cf' },
      { type: 'sticker', emoji: '🌸', x: 0.15, y: 0.14, size: 0.2, rotate: -12 },
      { type: 'sticker', emoji: '🐝', x: 0.84, y: 0.1, size: 0.12, rotate: 10 },
    ],
  },
  // 7
  {
    background: cream,
    elements: [{ type: 'text', text: 'the end,\nfor now', x: 0.5, y: 0.45, size: 0.12, rotate: -3 }],
  },
  // 8 — inside back cover
  {
    background: { type: 'solid', color: '#c7986a' },
    stitch: true,
    elements: [{ type: 'sticker', emoji: '🌷', x: 0.5, y: 0.5, size: 0.3, rotate: -6 }],
  },
];
