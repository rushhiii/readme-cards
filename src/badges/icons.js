// @ts-check
// One line-icon set for the badges and the terminal card. Every icon sits on
// the same 16×16 grid with a 1.5px rounded stroke and a faint fill, so a row
// of badges reads as one family. They paint with currentColor.

/**
 * @param {string} solid Shapes that get the faint fill as well as the stroke.
 * @param {string} lines Shapes that are only stroked.
 * @returns {string} SVG group.
 */
const line = (solid, lines = "") =>
  `<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="currentColor" fill-opacity=".2">${solid}</g>${lines}</g>`;

const lineIcons = {
  eye: line(
    `<path d="M1.25 8S3.6 3.25 8 3.25 14.75 8 14.75 8 12.4 12.75 8 12.75 1.25 8 1.25 8Z"/>`,
    `<circle cx="8" cy="8" r="1.75" fill="currentColor"/>`,
  ),
  star: line(
    `<path d="M8 1.5 10 5.75l4.65.6-3.4 3.2.85 4.6L8 11.9l-4.1 2.25.85-4.6-3.4-3.2 4.65-.6Z"/>`,
  ),
  fork: line(
    `<circle cx="3.75" cy="3.25" r="2"/><circle cx="12.25" cy="3.25" r="2"/><circle cx="8" cy="12.75" r="2"/>`,
    `<path d="M3.75 5.25V6a2 2 0 0 0 2 2h4.5a2 2 0 0 0 2-2v-.75M8 8v2.75"/>`,
  ),
  people: line(
    `<circle cx="6" cy="4.75" r="2.75"/><path d="M1.25 13.75C1.25 11.1 3.3 9.75 6 9.75s4.75 1.35 4.75 4Z"/>`,
    `<path d="M10.75 2.2a2.75 2.75 0 0 1 0 5.1M12.6 10.1c1.4.6 2.15 1.8 2.15 3.65"/>`,
  ),
  "person-add": line(
    `<circle cx="6" cy="4.75" r="2.75"/><path d="M1.25 13.75C1.25 11.1 3.3 9.75 6 9.75s4.75 1.35 4.75 4Z"/>`,
    `<path d="M12.75 2.75v4M10.75 4.75h4"/>`,
  ),
};

export { lineIcons };
