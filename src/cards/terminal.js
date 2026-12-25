// @ts-check
// A terminal that types whoami, ls ~/projects and cat live.txt, waits, runs
// clear and starts again. GitHub shows SVGs as images, so a link inside one
// can't be clicked. Instead the README image carries `ismap`: the browser adds
// the click's position to the link, and terminalTarget says what is there.

import { getCardColors } from "../common/color.js";
import { wrapTextMultiline } from "../common/fmt.js";
import { encodeHTML } from "../common/html.js";
import { CUSTOM_TERMINAL_THEMES } from "../../themes/custom.js";
import { themes } from "../../themes/index.js";

// Fits a 390px phone unshrunk, so clicks land where they are drawn, yet leaves
// no sliver beside it on a 440px one, where GitHub would break text by letter.
const WIDTH = 356;
const PAD = 18;
const CELL = 7.5; // Width of one character; textLength holds fonts to it.
const COLUMNS = Math.floor((WIDTH - PAD * 2) / CELL);
const FONT_SIZE = 13;
const LINE = 20;
const PROMPT_GAP = 28; // From an answer to the next prompt.
const COLUMN_GAP = 3; // Characters between two names.

// Seconds.
const START = 0.8;
const PER_CHAR = 0.075;
const ANSWER = 0.15;
const THINK = 0.7;
const HOLD = 10;
const BLANK = 0.3;

/**
 * @param {number} n Number.
 * @returns {number} Rounded to 3 places.
 */
const round = (n) => Math.round(n * 1000) / 1000;

/**
 * @param {string} text Text.
 * @returns {string} Escaped for text and attributes.
 */
const esc = (text) => encodeHTML(text).replace(/"/g, "&#34;");

/**
 * @param {string} text Text.
 * @param {number} max Longest length.
 * @returns {string} Text, cut with an ellipsis when it is longer.
 */
const truncate = (text, max) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/**
 * Text held to the character grid, whatever monospace font the reader has.
 *
 * @param {string} text Text.
 * @param {number} x Left edge.
 * @param {number} y Baseline.
 * @param {string} fill Colour.
 * @returns {string} SVG text.
 */
const gridText = (text, x, y, fill) =>
  `<text x="${round(x)}" y="${y}" fill="${fill}" textLength="${round(text.length * CELL)}">${esc(text)}</text>`;

/**
 * @typedef {import("../fetchers/terminal").TerminalData} TerminalData
 * @typedef {{
 *   username: string,
 *   labels?: string[],
 *   theme?: string,
 *   title_color?: string,
 *   text_color?: string,
 *   icon_color?: string,
 *   bg_color?: string,
 *   border_color?: string,
 *   border_radius?: number,
 *   hide_border?: boolean,
 *   disable_animations?: boolean,
 * }} TerminalOptions
 */

/**
 * @param {TerminalOptions} options Options.
 * @returns {{ prompt: string, command: string, output: string, link: string, bg: string, border: string }} Colours.
 */
const terminalColors = ({ theme = "default", ...options }) => {
  const name = theme in themes ? theme : "default";
  const { titleColor, textColor, iconColor, bgColor, borderColor } =
    getCardColors({ ...options, theme: name });
  const house =
    CUSTOM_TERMINAL_THEMES[
      /** @type {keyof typeof CUSTOM_TERMINAL_THEMES} */ (name)
    ];
  return {
    prompt: (!options.icon_color && house?.prompt) || iconColor,
    link: (!options.title_color && house?.link) || titleColor,
    output: (!options.text_color && house?.output) || textColor,
    command: textColor,
    // Terminals are one flat colour: a gradient gives its first.
    bg: Array.isArray(bgColor) ? `#${bgColor[1]}` : bgColor,
    border: borderColor,
  };
};

/**
 * Where everything sits. Drawing and clicking share it, so they can't differ.
 *
 * @param {TerminalData} data Data.
 * @param {string[]} labels Names to print instead of the repositories' own.
 * @returns {{
 *   bio: string[],
 *   names: { text: string, x: number, y: number }[],
 *   columnX: number,
 *   lsY: number,
 *   catY: number,
 *   endY: number,
 *   height: number,
 * }} Baselines and positions; a missing command's baseline is 0.
 */
const layout = (data, labels) => {
  const bio = wrapTextMultiline(data.bio || data.name, COLUMNS, 2);
  let y = 32 + bio.length * LINE;

  const texts = data.repos.map((repo, i) =>
    truncate(labels[i] || repo.name, COLUMNS),
  );
  const longest = (/** @type {number} */ column) =>
    Math.max(
      0,
      ...texts.filter((_, i) => i % 2 === column).map((text) => text.length),
    );
  // Like ls: two columns when the names fit, one when they don't.
  const perRow = longest(0) + COLUMN_GAP + longest(1) <= COLUMNS ? 2 : 1;
  const columnX = perRow === 2 ? PAD + (longest(0) + COLUMN_GAP) * CELL : WIDTH;
  const lsY = texts.length ? (y += PROMPT_GAP) : 0;
  const names = texts.map((text, i) => ({
    text,
    x: i % perRow ? columnX : PAD,
    y: lsY + LINE * (Math.floor(i / perRow) + 1),
  }));
  y = names.at(-1)?.y ?? y;

  const catY = data.site ? (y += PROMPT_GAP) : 0;
  if (catY) {
    y += LINE;
  }
  const endY = y + PROMPT_GAP;
  return { bio, names, columnX, lsY, catY, endY, height: endY + 18 };
};

/**
 * What is at a point of the card.
 *
 * @param {TerminalData} data Data.
 * @param {string[]} labels As drawn.
 * @param {number} x Pixels from the left.
 * @param {number} y Pixels from the top.
 * @returns {{ repo?: string, site?: boolean }} A repository, the site, or
 *   neither.
 */
const terminalTarget = (data, labels, x, y) => {
  const { names, columnX, catY, endY } = layout(data, labels);
  // Each target reaches halfway to its neighbours, so near misses still count.
  // Safari counts the 20px GitHub pads a right-aligned image with, so the gap
  // between the columns belongs to the left one.
  const right = x >= columnX - CELL / 2;
  const index = names.findIndex(
    (name) =>
      y >= name.y - 15 && y < name.y + 5 && right === (name.x === columnX),
  );
  if (index >= 0) {
    return { repo: data.repos[index].name };
  }
  return catY && y >= catY - 15 && y < endY - 15 ? { site: true } : {};
};

/**
 * Render the terminal.
 *
 * @param {TerminalData} data Data.
 * @param {TerminalOptions} options Options.
 * @returns {string} SVG.
 */
const renderTerminalCard = (data, options) => {
  const { username, labels = [], border_radius = 4.5 } = options;
  const colors = terminalColors(options);
  const { bio, names, lsY, catY, endY, height } = layout(data, labels);
  const user = `${username}:~`;
  const commandX = PAD + (user.length + 2.5) * CELL;
  const site = truncate(
    data.site.replace(/^https?:\/\//i, "").replace(/\/$/, ""),
    COLUMNS,
  );

  /** @type {((total: number, clearAt: number) => string)[]} */
  const rules = [];
  let body = "";
  let time = 0;
  let count = 0;

  /**
   * Wrap markup that appears at a time and leaves when the screen clears.
   *
   * @param {string} markup SVG.
   * @param {number} at Seconds.
   * @returns {string} SVG.
   */
  const show = (markup, at) => {
    const id = `s${count++}`;
    rules.push((total, clearAt) => {
      const p = (/** @type {number} */ s) => round((s / total) * 100);
      return `@keyframes ${id}{0%,${p(at)}%{opacity:0}${p(at + 0.01)}%,${p(clearAt)}%{opacity:1}${p(clearAt + 0.01)}%,to{opacity:0}}.${id}{animation-name:${id}}`;
    });
    return `<g class="a ${id}">${markup}</g>`;
  };

  /**
   * A prompt that waits, then has a command typed at it.
   *
   * @param {string} command Command.
   * @param {number} y Baseline.
   * @param {boolean} last Whether this is the closing prompt, which rests with
   *   a blinking cursor and is typed at only while the loop runs.
   */
  const prompt = (command, y, last = false) => {
    const from = time;
    const typeAt = from + (last ? HOLD : from === 0 ? START : THINK);
    const typedAt = typeAt + command.length * PER_CHAR;
    const id = `t${count++}`;
    const arrowX = PAD + user.length * CELL + 1;
    const ps1 =
      gridText(user, PAD, y, colors.prompt) +
      `<path d="M${round(arrowX)} ${y - 9.5}l10.5 5-10.5 5 2.6-5z" fill="${colors.prompt}"/>`;
    // The transparent box gives the reveal an exact width to work across.
    const typed = `<g class="a ${id}"${last ? ' opacity="0"' : ""}><rect x="${round(commandX)}" y="${y - 14}" width="${round(command.length * CELL)}" height="20" fill="none"/>${gridText(command, commandX, y, colors.command)}</g>`;
    const cursor = `<g class="a ${id}c"${last ? "" : ' opacity="0"'}><rect${last ? ' class="blink"' : ""} x="${round(commandX + 1)}" y="${y - 11.5}" width="7" height="15" fill="${colors.command}"/></g>`;
    rules.push((total, clearAt) => {
      const p = (/** @type {number} */ s) => round((s / total) * 100);
      const steps = `animation-timing-function:steps(${command.length})`;
      const typed = "opacity:1;clip-path:inset(-4px 0 -4px 0)";
      // Some browsers measure text short, so uncover a little extra at rest.
      const shown = "opacity:1;clip-path:inset(-4px -4px -4px 0)";
      const hidden = "opacity:1;clip-path:inset(-4px 100% -4px 0)";
      const width = round(command.length * CELL);
      const gone = last ? clearAt : typedAt + ANSWER;
      return (
        `@keyframes ${id}{0%{${hidden}}${p(typeAt)}%{${hidden};${steps}}${p(typedAt)}%{${typed}}${p(typedAt + 0.01)}%,${p(clearAt)}%{${shown}}${p(clearAt + 0.01)}%,to{${hidden}}}.${id}{animation-name:${id}}` +
        `@keyframes ${id}c{${from ? `0%,${p(from)}%{opacity:0;transform:none}` : ""}${p(from + (from ? 0.01 : 0))}%{opacity:1;transform:none}${p(typeAt)}%{opacity:1;transform:none;${steps}}${p(typedAt)}%,${p(gone)}%{opacity:1;transform:translateX(${width}px)}${p(gone + 0.01)}%,${from ? "to" : p(clearAt) + "%"}{opacity:0;transform:none}${from ? "" : `${p(clearAt + 0.01)}%,to{opacity:1;transform:none}`}}.${id}c{animation-name:${id}c}`
      );
    });
    // The first prompt never leaves: it is what clear leaves behind.
    body += from ? show(ps1, from) : ps1;
    body += typed + cursor;
    time = typedAt + ANSWER;
  };

  /**
   * Print a line of output.
   *
   * @param {string} markup Escaped text.
   * @param {number} y Baseline.
   */
  const print = (markup, y) => {
    body += show(
      `<text x="${PAD}" y="${y}" fill="${colors.output}">${markup}</text>`,
      time,
    );
  };

  prompt("whoami", 32);
  bio.forEach((line, i) => print(line, 32 + LINE * (i + 1)));
  if (lsY) {
    prompt("ls ~/projects", lsY);
    body += show(
      names.map(({ text, x, y }) => gridText(text, x, y, colors.link)).join(""),
      time,
    );
  }
  if (catY) {
    prompt("cat live.txt", catY);
    print(esc(site), catY + LINE);
  }
  prompt("clear", endY, true);

  const clearAt = time + 0.1;
  const total = clearAt + BLANK;
  const label = esc(
    [
      `Terminal. whoami: ${data.bio || data.name}`,
      names.length && `projects: ${names.map(({ text }) => text).join(", ")}`,
      site && `live: ${site}`,
    ]
      .filter(Boolean)
      .join(". "),
  );
  const motion = options.disable_animations
    ? ""
    : `@media (prefers-reduced-motion:no-preference){.a{animation:${round(total)}s linear infinite}.blink{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{opacity:0}}${rules
        .map((rule) => rule(total, clearAt))
        .join("")}}`;
  const border = options.hide_border
    ? ""
    : ` stroke="${colors.border}" stroke-width="1"`;
  const inset = options.hide_border ? 0 : 0.5;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${label}"><title>${label}</title><style>text{font:${FONT_SIZE}px ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace;white-space:pre}${motion}</style><rect x="${inset}" y="${inset}" width="${WIDTH - inset * 2}" height="${height - inset * 2}" rx="${border_radius}" fill="${colors.bg}"${border}/>${body}</svg>`;
};

export { renderTerminalCard, terminalTarget };
