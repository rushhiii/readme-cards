// @ts-check
// "for-the-badge" badges, drawn the way shields.io draws them: 28px tall,
// uppercase Verdana, a light label on the left and a bold message on the
// right, with an optional 14px icon before the label.

import { icons } from "../common/icons.js";
import { encodeHTML } from "../common/html.js";
import { CSS_COLORS } from "../streak/colors.js";
import { verdanaWidth } from "./verdana.js";

const HEIGHT = 28;
const FONT_SIZE = 10;
const LETTER_SPACING = 1.25;
const PADDING = 12;
const LOGO_SIZE = 14;
const LOGO_LEFT = 9;
const LOGO_GAP = 6;

/** Octicon paths (16×16) a badge can show with `logo=`. */
const LOGOS = {
  star: icons.star,
  fork: icons.fork,
  eye: icons.reviews,
  repo: icons.contribs,
  "person-add": `<path d="M7.9 8.548h-.001a5.528 5.528 0 0 1 3.1 4.659.75.75 0 1 1-1.498.086A4.01 4.01 0 0 0 5.5 9.5a4.01 4.01 0 0 0-4.001 3.793.75.75 0 1 1-1.498-.085 5.527 5.527 0 0 1 3.1-4.66 3.5 3.5 0 1 1 4.799 0ZM13.25 0a.75.75 0 0 1 .75.75V2h1.25a.75.75 0 0 1 0 1.5H14v1.25a.75.75 0 0 1-1.5 0V3.5h-1.25a.75.75 0 0 1 0-1.5h1.25V.75a.75.75 0 0 1 .75-.75ZM5.5 4a2 2 0 1 0-.001 3.999A2 2 0 0 0 5.5 4Z"/>`,
  github: `<path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/>`,
};

/** shields.io's named colours, so `labelColor=gray` looks the same. */
const NAMED = {
  brightgreen: "#44cc11",
  green: "#97ca00",
  yellow: "#dfb317",
  yellowgreen: "#a4a61d",
  orange: "#fe7d37",
  red: "#e05d44",
  blue: "#007ec6",
  grey: "#555555",
  gray: "#555555",
  lightgrey: "#9f9f9f",
  lightgray: "#9f9f9f",
};

const HEX = /^([a-f0-9]{3}|[a-f0-9]{6}|[a-f0-9]{8})$/i;

/**
 * A safe colour from a query value: hex without "#", a shields name or a CSS
 * name. Anything else falls back.
 *
 * @param {string | undefined} value Query value.
 * @param {string} fallback Colour to use instead.
 * @returns {string} Colour.
 */
const parseColor = (value, fallback) => {
  const raw = (value || "").trim().toLowerCase().replace(/^#/, "");
  if (HEX.test(raw)) {
    return `#${raw}`;
  }
  if (raw in NAMED) {
    return NAMED[/** @type {keyof typeof NAMED} */ (raw)];
  }
  if (CSS_COLORS.includes(raw)) {
    return raw;
  }
  return fallback;
};

/**
 * Text colour for a background: dark on light, white on dark, using the
 * same brightness cut-off as shields.io.
 *
 * @param {string} background Background colour.
 * @returns {string} Text colour.
 */
const textColorFor = (background) => {
  const hex = background.startsWith("#") ? background.slice(1) : "";
  if (!hex) {
    return background === "white" ? "#333" : "#fff";
  }
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return brightness > 0.69 ? "#333" : "#fff";
};

/**
 * @param {string} text Uppercased text.
 * @param {boolean} bold Bold weight.
 * @returns {number} Width including letter spacing.
 */
const textWidth = (text, bold) =>
  verdanaWidth(text, FONT_SIZE, bold) + LETTER_SPACING * [...text].length;

/**
 * @param {number} n Number.
 * @returns {number} Rounded to 2 places.
 */
const round = (n) => Math.round(n * 100) / 100;

/**
 * @typedef {{
 *   label: string,
 *   message: string,
 *   labelColor?: string,
 *   color?: string,
 *   logo?: string,
 *   logoColor?: string,
 * }} BadgeOptions
 */

/**
 * Render a badge.
 *
 * @param {BadgeOptions} options Options; colours are already parsed.
 * @returns {string} SVG.
 */
const renderBadge = ({
  label,
  message,
  labelColor = "#555555",
  color = "#000000",
  logo,
  logoColor,
}) => {
  const labelText = label.toUpperCase();
  const messageText = message.toUpperCase();
  const path =
    logo && logo in LOGOS
      ? LOGOS[/** @type {keyof typeof LOGOS} */ (logo)]
      : "";
  const hasLabel = labelText.length > 0;

  const labelTextWidth = hasLabel ? textWidth(labelText, false) : 0;
  const messageTextWidth = textWidth(messageText, true);
  const labelStart = path ? LOGO_LEFT + LOGO_SIZE + LOGO_GAP : PADDING;
  let labelWidth = 0;
  if (hasLabel) {
    labelWidth = round(labelStart + labelTextWidth + PADDING);
  } else if (path) {
    labelWidth = LOGO_LEFT * 2 + LOGO_SIZE;
  }
  const messageWidth = round(messageTextWidth + PADDING * 2);
  const width = round(labelWidth + messageWidth);

  const labelInk = textColorFor(labelColor);
  const messageInk = textColorFor(color);
  const title = encodeHTML(
    hasLabel ? `${labelText}: ${messageText}` : messageText,
  );

  const logoMarkup = path
    ? `<svg x="${LOGO_LEFT}" y="${(HEIGHT - LOGO_SIZE) / 2}" width="${LOGO_SIZE}" height="${LOGO_SIZE}" viewBox="0 0 16 16" fill="${logoColor || labelInk}">${path}</svg>`
    : "";
  const labelMarkup = hasLabel
    ? `<text transform="scale(.1)" x="${round((labelStart + labelTextWidth / 2) * 10)}" y="175" textLength="${round(labelTextWidth * 10)}" fill="${labelInk}">${encodeHTML(labelText)}</text>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${title}"><title>${title}</title><g shape-rendering="crispEdges"><rect width="${labelWidth}" height="${HEIGHT}" fill="${labelColor}"/><rect x="${labelWidth}" width="${messageWidth}" height="${HEIGHT}" fill="${color}"/></g>${logoMarkup}<g text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="100">${labelMarkup}<text transform="scale(.1)" x="${round((labelWidth + messageWidth / 2) * 10)}" y="175" textLength="${round(messageTextWidth * 10)}" font-weight="bold" fill="${messageInk}">${encodeHTML(messageText)}</text></g></svg>`;
};

export { renderBadge, parseColor, textColorFor, LOGOS };
