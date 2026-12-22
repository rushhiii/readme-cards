// @ts-check
// A dev quote card. Same layouts as PiyushSuthar/github-readme-quotes
// (vertical 300×300, horizontal 600×200), drawn as plain SVG in the type
// the other cards use, so it renders inside GitHub's image proxy.

import { Card } from "../common/Card.js";
import { getCardColors } from "../common/color.js";
import { encodeHTML } from "../common/html.js";
import { measureText } from "../common/render.js";

const LAYOUTS = {
  vertical: { width: 300, height: 300 },
  horizontal: { width: 600, height: 200 },
};
const PADDING = 25;
const MARK_SIZE = 52;
const AUTHOR_SIZE = 14;
const GAP = 10;
/** measureText models a regular weight; semibold runs about 6% wider. */
const SEMIBOLD = 1.06;

/**
 * Break text into lines no wider than `width`.
 *
 * @param {string} text Text.
 * @param {number} size Font size.
 * @param {number} width Line width.
 * @returns {string[]} Lines.
 */
const wrapLines = (text, size, width) => {
  /** @type {string[]} */
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measureText(next, size) * SEMIBOLD > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines;
};

/**
 * @typedef {{
 *   type?: string,
 *   theme?: string,
 *   title_color?: string,
 *   text_color?: string,
 *   icon_color?: string,
 *   bg_color?: string,
 *   border_color?: string,
 *   hide_border?: boolean,
 *   border_radius?: number,
 *   disable_animations?: boolean,
 * }} QuoteCardOptions
 */

/**
 * Render a quote card. The quote takes the title colour, the author the text
 * colour and the quote marks the icon colour.
 *
 * @param {{ text: string, author: string }} quote Quote.
 * @param {QuoteCardOptions} [options] Options.
 * @returns {string} SVG.
 */
const renderQuoteCard = (quote, options = {}) => {
  const layout =
    options.type === "horizontal" ? LAYOUTS.horizontal : LAYOUTS.vertical;
  const { width, height } = layout;
  const colors = getCardColors({
    title_color: options.title_color,
    text_color: options.text_color,
    icon_color: options.icon_color,
    bg_color: options.bg_color,
    border_color: options.border_color,
    theme: options.theme || "default",
  });

  // Fit the quote: shrink the type until the block fits inside the card.
  const textWidth = width - PADDING * 2;
  const fixed = MARK_SIZE * 2 * 0.55 + AUTHOR_SIZE + GAP * 3;
  let size = 17;
  let lines = wrapLines(quote.text, size, textWidth);
  while (
    size > 11 &&
    lines.length * size * 1.4 + fixed > height - PADDING * 2
  ) {
    size -= 1;
    lines = wrapLines(quote.text, size, textWidth);
  }
  const lineHeight = Math.round(size * 1.4);
  const markHeight = MARK_SIZE * 0.55;
  const blockHeight =
    markHeight +
    GAP +
    lines.length * lineHeight +
    GAP +
    markHeight +
    GAP +
    AUTHOR_SIZE;

  const center = width / 2;
  let y = (height - blockHeight) / 2;
  const open = y + markHeight;
  y = open + GAP;
  const textTop = y + size;
  y += lines.length * lineHeight + GAP;
  const close = y + markHeight;
  const author = close + GAP + AUTHOR_SIZE;

  const card = new Card({
    width,
    // setHideTitle takes 30px back off for the title it removes.
    height: height + 30,
    border_radius: options.border_radius,
    colors,
  });
  card.setHideBorder(Boolean(options.hide_border));
  card.setHideTitle(true);
  if (options.disable_animations) {
    card.disableAnimations();
  }
  card.setAccessibilityLabel({
    title: `Quote by ${encodeHTML(quote.author)}`,
    desc: encodeHTML(`${quote.text} (${quote.author})`),
  });
  card.setCSS(`
    .quote { font: 600 ${size}px 'Segoe UI', Ubuntu, "Helvetica Neue", Sans-Serif; fill: ${colors.titleColor}; }
    .mark { font: 700 ${MARK_SIZE}px Georgia, 'Times New Roman', serif; fill: ${colors.iconColor}; }
    .author { font: italic 400 ${AUTHOR_SIZE}px 'Segoe UI', Ubuntu, "Helvetica Neue", Sans-Serif; fill: ${colors.textColor}; }
    .fade { opacity: 0; animation: fadeInAnimation 0.6s ease-in-out forwards; }
  `);

  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${center}" dy="${i === 0 ? 0 : lineHeight}">${encodeHTML(line)}</tspan>`,
    )
    .join("");

  // The body is translated down by the padding; undo it to place absolutely.
  return card.render(`
    <g transform="translate(0, ${-PADDING})" text-anchor="middle">
      <text class="mark fade" x="${center}" y="${open + MARK_SIZE * 0.45}">“</text>
      <text class="quote fade" x="${center}" y="${textTop}" style="animation-delay: 150ms">${tspans}</text>
      <text class="mark fade" x="${center}" y="${close + MARK_SIZE * 0.45}" style="animation-delay: 300ms">”</text>
      <text class="author fade" x="${center}" y="${author}" style="animation-delay: 450ms">— ${encodeHTML(quote.author)}</text>
    </g>
  `);
};

export { renderQuoteCard, wrapLines };
