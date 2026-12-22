// @ts-check
// Streak card, ported from DenverCoder1/github-readme-streak-stats api/card.php
// (MIT). Geometry, colours, animations and parameters match the original so
// existing streak URLs render the same.

import { CSS_COLORS } from "../streak/colors.js";
import { DAY_NAMES } from "../streak/stats.js";
import { STREAK_THEMES } from "../streak/themes.js";
import { CUSTOM_STREAK_THEMES } from "../../themes/custom.js";
import { STREAK_TRANSLATIONS } from "../streak/translations.js";

/**
 * @typedef {Record<string, string | undefined>} StreakParams
 * @typedef {import("../streak/stats.js").StreakStats} StreakStats
 * @typedef {Record<string, string>} StreakTheme
 */

const FONT = `font-family='"Segoe UI", Ubuntu, sans-serif'`;

/**
 * PHP htmlspecialchars.
 *
 * @param {string} str Text.
 * @returns {string} Escaped text.
 */
const escapeHTML = (str) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

/**
 * "zh-hans_tw" -> "zh_Hans_TW", invalid -> "en" (PHP normalizeLocaleCode).
 *
 * @param {string} code Locale code.
 * @returns {string} Normalized code with underscores.
 */
const normalizeLocaleCode = (code) => {
  const match =
    /^([a-z]{2,3})(?:[_-]([a-z]{4}))?(?:[_-]([0-9]{3}|[a-z]{2}))?$/i.exec(code);
  if (!match) {
    return "en";
  }
  const [, language, script = "", region = ""] = match;
  return [
    language.toLowerCase(),
    script && script.charAt(0).toUpperCase() + script.slice(1).toLowerCase(),
    region.toUpperCase(),
  ]
    .filter(Boolean)
    .join("_");
};

/**
 * @param {string} code Normalized locale code.
 * @returns {string} A BCP 47 tag Intl accepts, or "en".
 */
const toIntlLocale = (code) => {
  const tag = code.replace(/_/g, "-");
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(tag).length ? tag : "en";
  } catch {
    return "en";
  }
};

/**
 * Translations for a locale with English fallbacks.
 *
 * @param {string} localeCode Locale code.
 * @returns {Record<string, any>} Translations.
 */
const getTranslations = (localeCode) => {
  let code = normalizeLocaleCode(localeCode);
  /** @type {Record<string, any>} */
  const all = STREAK_TRANSLATIONS;
  if (!(code in all)) {
    code = code.split("_")[0];
  }
  let translations = all[code] || {};
  if (typeof translations === "string") {
    translations = all[translations];
  }
  return { ...all.en, ...translations };
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * @param {number} day Day of month.
 * @returns {string} English ordinal suffix.
 */
const ordinalSuffix = (day) => {
  if (day % 100 >= 11 && day % 100 <= 13) {
    return "th";
  }
  return { 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th";
};

/**
 * Format a UTC date with a PHP date() format string (common characters).
 *
 * @param {Date} date Date.
 * @param {string} format PHP format, e.g. "j/n/Y" or "M j, Y".
 * @returns {string} Formatted date.
 */
const formatPHPDate = (date, format) => {
  const d = date.getUTCDate();
  const w = date.getUTCDay();
  const m = date.getUTCMonth();
  const y = date.getUTCFullYear();
  const pad = (/** @type {number} */ n) => String(n).padStart(2, "0");
  /** @type {Record<string, () => string>} */
  const tokens = {
    d: () => pad(d),
    D: () => WEEKDAYS[w].slice(0, 3),
    j: () => String(d),
    l: () => WEEKDAYS[w],
    N: () => String(w === 0 ? 7 : w),
    S: () => ordinalSuffix(d),
    w: () => String(w),
    F: () => MONTHS[m],
    M: () => MONTHS[m].slice(0, 3),
    m: () => pad(m + 1),
    n: () => String(m + 1),
    Y: () => String(y),
    y: () => String(y).slice(-2),
  };
  let out = "";
  for (let i = 0; i < format.length; i++) {
    const ch = format[i];
    if (ch === "\\" && i + 1 < format.length) {
      out += format[++i];
    } else {
      out += tokens[ch] ? tokens[ch]() : ch;
    }
  }
  return out;
};

/**
 * Human-readable date; the year is dropped for dates in the current year.
 *
 * @param {string} dateString YYYY-MM-DD.
 * @param {string | undefined} format PHP date format, brackets mark the year part.
 * @param {string} locale Intl locale.
 * @param {Date} now Current time.
 * @returns {string} Formatted date (unescaped).
 */
const formatDate = (dateString, format, locale, now) => {
  const date = new Date(`${dateString}T00:00:00Z`);
  const sameYear = date.getUTCFullYear() === now.getUTCFullYear();
  let formatted;
  if (format) {
    formatted = formatPHPDate(
      date,
      sameYear ? format.replace(/\[.*?\]/g, "") : format.replace(/[[\]]/g, ""),
    );
  } else {
    formatted = new Intl.DateTimeFormat(locale, {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      ...(sameYear ? {} : { year: "numeric" }),
    }).format(date);
  }
  return formatted;
};

/**
 * @param {string[]} days Three-letter English day names.
 * @param {string} locale Intl locale.
 * @returns {string[]} Short day names in the locale.
 */
const translateDays = (days, locale) => {
  if (locale === "en") {
    return days;
  }
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "short",
  });
  // 2023-01-01 was a Sunday.
  return days.map((day) =>
    formatter.format(new Date(Date.UTC(2023, 0, 1 + DAY_NAMES.indexOf(day)))),
  );
};

const HEX = /^([a-f0-9]{3}|[a-f0-9]{4}|[a-f0-9]{6}|[a-f0-9]{8})$/;
const GRADIENT = /^-?[0-9]+,[a-f0-9]{3,8}(,[a-f0-9]{3,8})+$/;

/**
 * Theme colours with validated per-colour overrides from the query.
 *
 * @param {StreakParams} params Query parameters.
 * @returns {StreakTheme} Theme, with `backgroundGradient` markup.
 */
const getRequestedTheme = (params) => {
  /** @type {Record<string, StreakTheme>} */
  const themes = { ...STREAK_THEMES, ...CUSTOM_STREAK_THEMES };
  const name = (params.theme || "default").replace(/_/g, "-").toLowerCase();
  const theme = { ...(themes[name] || themes.default) };

  for (const prop of Object.keys(theme)) {
    const raw = params[prop];
    if (typeof raw !== "string") {
      continue;
    }
    const value = raw.toLowerCase();
    if (HEX.test(value)) {
      theme[prop] = `#${value}`;
    } else if (CSS_COLORS.includes(value)) {
      theme[prop] = value;
    } else if (prop === "background" && GRADIENT.test(value)) {
      theme[prop] = value;
    }
  }

  if (params.hide_border === "true") {
    theme.border = "#0000";
  }

  let gradient = "";
  const parts = (theme.background || "").split(",");
  if (parts.length >= 3) {
    theme.background = "url(#gradient)";
    const stops = parts.slice(1);
    gradient = `<linearGradient id='gradient' gradientTransform='rotate(${parts[0]})' gradientUnits='userSpaceOnUse'>`;
    stops.forEach((color, index) => {
      gradient += `<stop offset='${(index * 100) / (stops.length - 1)}%' stop-color='#${color}' />`;
    });
    gradient += "</linearGradient>";
  }
  theme.backgroundGradient = gradient;
  return theme;
};

/**
 * Word wrap that respects multi-byte characters.
 *
 * @param {string} str Text.
 * @param {number} width Max characters per line.
 * @returns {string} Wrapped text.
 */
const wordWrap = (str, width) => {
  let out = str.replace(new RegExp(`(.{1,${width}})(?:\\s|$)`, "gu"), "$1\n");
  out = out.replace(new RegExp(`(\\S{${width}})(?=\\S)`, "gu"), "$1\n");
  return out.replace(/\n+$/, "");
};

/**
 * Split long text into two <tspan> lines.
 *
 * @param {string} text Text.
 * @param {number} maxChars Max characters per line.
 * @param {number} line1Offset dy of the first line.
 * @returns {string} Escaped text, possibly with tspans.
 */
const splitLines = (text, maxChars, line1Offset) => {
  let value = text;
  if (maxChars > 0 && [...value].length > maxChars && !value.includes("\n")) {
    value = value.includes(" - ")
      ? value.replace(/ - /g, "\n- ")
      : wordWrap(value, maxChars);
  }
  return escapeHTML(value).replace(
    /^(.*)\n(.*)/,
    `<tspan x='0' dy='${line1Offset}'>$1</tspan><tspan x='0' dy='16'>$2</tspan>`,
  );
};

/**
 * @param {StreakParams} params Query parameters.
 * @param {number} numColumns Visible columns.
 * @returns {number} Card width.
 */
const getCardWidth = (params, numColumns = 3) =>
  Math.max(100 * numColumns, parseInt(params.card_width ?? "495", 10) || 0);

/**
 * @param {StreakParams} params Query parameters.
 * @returns {number} Card height.
 */
const getCardHeight = (params) =>
  Math.max(170, parseInt(params.card_height ?? "195", 10) || 0);

/**
 * @param {StreakParams} params Query parameters.
 * @returns {number} Border radius.
 */
const getBorderRadius = (params) => {
  const value = parseFloat(params.border_radius ?? "");
  return Number.isFinite(value) && value >= 0 ? value : 4.5;
};

/**
 * @param {number} num Number.
 * @param {string} locale Intl locale.
 * @param {boolean} short Use K/M/B suffixes.
 * @returns {string} Formatted number.
 */
const formatNumber = (num, locale, short) => {
  let value = num;
  let suffix = "";
  if (short) {
    const units = ["", "K", "M", "B", "T"];
    let i = 0;
    for (; value >= 1000 && i < units.length - 1; i++) {
      value /= 1000;
    }
    suffix = units[i];
    value = Math.round(value * 10) / 10;
  }
  return new Intl.NumberFormat(locale).format(value) + suffix;
};

/**
 * @param {string} start Formatted start.
 * @param {string} end Formatted end.
 * @returns {string} "start" or "start - end".
 */
const range = (start, end) => (start === end ? start : `${start} - ${end}`);

/**
 * Render the streak card.
 *
 * @param {StreakStats} stats Streak stats.
 * @param {StreakParams} params Query parameters.
 * @param {Date=} now Current time (for tests).
 * @returns {string} SVG.
 */
const renderStreakCard = (stats, params = {}, now = new Date()) => {
  const theme = getRequestedTheme(params);
  const localeCode = normalizeLocaleCode(params.locale || "en");
  const locale = toIntlLocale(localeCode);
  const t = getTranslations(localeCode);
  const direction = t.rtl ? "rtl" : "ltr";
  const dateFormat = params.date_format || t.date_format;
  const borderRadius = getBorderRadius(params);

  const showTotal = params.hide_total_contributions !== "true";
  const showCurrent = params.hide_current_streak !== "true";
  const showLongest = params.hide_longest_streak !== "true";
  const numColumns =
    Number(showTotal) + Number(showCurrent) + Number(showLongest);

  const cardWidth = getCardWidth(params, numColumns);
  const columnWidth = numColumns > 0 ? cardWidth / numColumns : 0;
  const cardHeight = getCardHeight(params);
  const heightOffset = (cardHeight - 195) / 2;

  const barOffsets = [-999, -999];
  for (let i = 0; i < numColumns - 1; i++) {
    barOffsets[i] = columnWidth * (i + 1);
  }
  const columnOffsets = [];
  for (let i = 0; i < numColumns; i++) {
    columnOffsets.push(columnWidth / 2 + columnWidth * i);
  }
  if (direction === "rtl") {
    columnOffsets.reverse();
  }
  let next = 0;
  const totalX = showTotal ? columnOffsets[next++] : -999;
  const currentX = showCurrent ? columnOffsets[next++] : -999;
  const longestX = showLongest ? columnOffsets[next++] : -999;

  const barY = [28 + heightOffset / 2, 170 + heightOffset];
  const sideY = [48 + heightOffset, 84 + heightOffset, 114 + heightOffset];
  const currentY = [
    48 + heightOffset,
    108 + heightOffset,
    145 + heightOffset,
    71 + heightOffset,
    19.5 + heightOffset,
  ];

  const short = params.short_numbers === "true";
  const fmt = (/** @type {string} */ date) =>
    formatDate(date, dateFormat, locale, now);

  const total = formatNumber(stats.totalContributions, locale, short);
  const totalRange = `${fmt(stats.firstContribution)} - ${t.Present}`;
  const current = formatNumber(stats.currentStreak.length, locale, short);
  const currentRange = range(
    fmt(stats.currentStreak.start),
    fmt(stats.currentStreak.end),
  );
  const longest = formatNumber(stats.longestStreak.length, locale, short);
  const longestRange = range(
    fmt(stats.longestStreak.start),
    fmt(stats.longestStreak.end),
  );

  const maxLabel =
    numColumns > 0 ? Math.floor(cardWidth / numColumns / 7.5) : 0;
  const weekly = stats.mode === "weekly";
  const totalText = splitLines(t["Total Contributions"], maxLabel, -9);
  const currentText = splitLines(
    t[weekly ? "Week Streak" : "Current Streak"],
    maxLabel,
    -9,
  );
  const longestText = splitLines(
    t[weekly ? "Longest Week Streak" : "Longest Streak"],
    maxLabel,
    -9,
  );

  const maxDate = numColumns > 0 ? Math.floor(cardWidth / numColumns / 6) : 0;
  const totalRangeText = splitLines(totalRange, maxDate, 0);
  const currentRangeText = splitLines(currentRange, maxDate, 0);
  const longestRangeText = splitLines(longestRange, maxDate, 0);

  let excludedDays = "";
  if (stats.excludedDays && stats.excludedDays.length > 0) {
    const offset = direction === "rtl" ? cardWidth - 5 : 5;
    const days = translateDays(stats.excludedDays, locale).join(
      t.comma_separator ?? ", ",
    );
    const text = escapeHTML(t["Excluding {days}"].replace("{days}", days));
    excludedDays = `<g style='isolation: isolate'>
                <!-- Excluded Days -->
                <g transform='translate(${offset},187)'>
                    <text stroke-width='0' text-anchor='right' fill='${theme.excludeDaysLabel}' stroke='none' ${FONT} font-weight='400' font-size='10px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
                        * ${text}
                    </text>
                </g>
            </g>`;
  }

  const text = (
    /** @type {number} */ y,
    /** @type {string} */ fill,
    /** @type {string} */ weight,
    /** @type {string} */ size,
    /** @type {string} */ style,
    /** @type {string} */ body,
  ) =>
    `<text x='0' y='${y}' stroke-width='0' text-anchor='middle' fill='${fill}' stroke='none' ${FONT} font-weight='${weight}' font-size='${size}' font-style='normal' style='${style}'>
                        ${body}
                    </text>`;
  const fade = (/** @type {number} */ delay) =>
    `opacity: 0; animation: fadein 0.5s linear forwards ${delay}s`;

  return `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink'
                style='isolation: isolate' viewBox='0 0 ${cardWidth} ${cardHeight}' width='${cardWidth}px' height='${cardHeight}px' direction='${direction}'>
        <style>
            @keyframes currstreak {
                0% { font-size: 3px; opacity: 0.2; }
                80% { font-size: 34px; opacity: 1; }
                100% { font-size: 28px; opacity: 1; }
            }
            @keyframes fadein {
                0% { opacity: 0; }
                100% { opacity: 1; }
            }
        </style>
        <defs>
            <clipPath id='outer_rectangle'>
                <rect width='${cardWidth}' height='${cardHeight}' rx='${borderRadius}'/>
            </clipPath>
            <mask id='mask_out_ring_behind_fire'>
                <rect width='${cardWidth}' height='${cardHeight}' fill='white'/>
                <ellipse id='mask-ellipse' cx='${currentX}' cy='32' rx='13' ry='18' fill='black'/>
            </mask>
            ${theme.backgroundGradient}
        </defs>
        <g clip-path='url(#outer_rectangle)'>
            <g style='isolation: isolate'>
                <rect stroke='${theme.border}' fill='${theme.background}' rx='${borderRadius}' x='0.5' y='0.5' width='${cardWidth - 1}' height='${cardHeight - 1}'/>
            </g>
            <g style='isolation: isolate'>
                <line x1='${barOffsets[0]}' y1='${barY[0]}' x2='${barOffsets[0]}' y2='${barY[1]}' vector-effect='non-scaling-stroke' stroke-width='1' stroke='${theme.stroke}' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
                <line x1='${barOffsets[1]}' y1='${barY[0]}' x2='${barOffsets[1]}' y2='${barY[1]}' vector-effect='non-scaling-stroke' stroke-width='1' stroke='${theme.stroke}' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
            </g>
            <g style='isolation: isolate'>
                <!-- Total Contributions big number -->
                <g transform='translate(${totalX}, ${sideY[0]})'>
                    ${text(32, theme.sideNums, "700", "28px", fade(0.6), total)}
                </g>
                <!-- Total Contributions label -->
                <g transform='translate(${totalX}, ${sideY[1]})'>
                    ${text(32, theme.sideLabels, "400", "14px", fade(0.7), totalText)}
                </g>
                <!-- Total Contributions range -->
                <g transform='translate(${totalX}, ${sideY[2]})'>
                    ${text(32, theme.dates, "400", "12px", fade(0.8), totalRangeText)}
                </g>
            </g>
            <g style='isolation: isolate'>
                <!-- Current Streak label -->
                <g transform='translate(${currentX}, ${currentY[1]})'>
                    ${text(32, theme.currStreakLabel, "700", "14px", fade(0.9), currentText)}
                </g>
                <!-- Current Streak range -->
                <g transform='translate(${currentX}, ${currentY[2]})'>
                    ${text(21, theme.dates, "400", "12px", fade(0.9), currentRangeText)}
                </g>
                <!-- Ring around number -->
                <g mask='url(#mask_out_ring_behind_fire)'>
                    <circle cx='${currentX}' cy='${currentY[3]}' r='40' fill='none' stroke='${theme.ring}' stroke-width='5' style='${fade(0.4)}'></circle>
                </g>
                <!-- Fire icon -->
                <g transform='translate(${currentX}, ${currentY[4]})' stroke-opacity='0' style='${fade(0.6)}'>
                    <path d='M -12 -0.5 L 15 -0.5 L 15 23.5 L -12 23.5 L -12 -0.5 Z' fill='none'/>
                    <path d='M 1.5 0.67 C 1.5 0.67 2.24 3.32 2.24 5.47 C 2.24 7.53 0.89 9.2 -1.17 9.2 C -3.23 9.2 -4.79 7.53 -4.79 5.47 L -4.76 5.11 C -6.78 7.51 -8 10.62 -8 13.99 C -8 18.41 -4.42 22 0 22 C 4.42 22 8 18.41 8 13.99 C 8 8.6 5.41 3.79 1.5 0.67 Z M -0.29 19 C -2.07 19 -3.51 17.6 -3.51 15.86 C -3.51 14.24 -2.46 13.1 -0.7 12.74 C 1.07 12.38 2.9 11.53 3.92 10.16 C 4.31 11.45 4.51 12.81 4.51 14.2 C 4.51 16.85 2.36 19 -0.29 19 Z' fill='${theme.fire}' stroke-opacity='0'/>
                </g>
                <!-- Current Streak big number -->
                <g transform='translate(${currentX}, ${currentY[0]})'>
                    ${text(32, theme.currStreakNum, "700", "28px", "animation: currstreak 0.6s linear forwards", current)}
                </g>
            </g>
            <g style='isolation: isolate'>
                <!-- Longest Streak big number -->
                <g transform='translate(${longestX}, ${sideY[0]})'>
                    ${text(32, theme.sideNums, "700", "28px", fade(1.2), longest)}
                </g>
                <!-- Longest Streak label -->
                <g transform='translate(${longestX}, ${sideY[1]})'>
                    ${text(32, theme.sideLabels, "400", "14px", fade(1.3), longestText)}
                </g>
                <!-- Longest Streak range -->
                <g transform='translate(${longestX}, ${sideY[2]})'>
                    ${text(32, theme.dates, "400", "12px", fade(1.4), longestRangeText)}
                </g>
            </g>
            ${excludedDays}
        </g>
    </svg>
`;
};

/**
 * Render the streak error card (sad face + message).
 *
 * @param {string} message Message.
 * @param {StreakParams} params Query parameters.
 * @returns {string} SVG.
 */
const renderStreakError = (message, params = {}) => {
  const theme = getRequestedTheme(params);
  const borderRadius = getBorderRadius(params);
  const cardWidth = getCardWidth(params);
  const center = cardWidth / 2;
  const cardHeight = getCardHeight(params);
  const heightOffset = (cardHeight - 195) / 2;
  const labelY = cardHeight / 2 + 10.5;

  return `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' style='isolation: isolate' viewBox='0 0 ${cardWidth} ${cardHeight}' width='${cardWidth}px' height='${cardHeight}px'>
        <defs>
            <clipPath id='outer_rectangle'>
                <rect width='${cardWidth}' height='${cardHeight}' rx='${borderRadius}'/>
            </clipPath>
            ${theme.backgroundGradient}
        </defs>
        <g clip-path='url(#outer_rectangle)'>
            <g style='isolation: isolate'>
                <rect stroke='${theme.border}' fill='${theme.background}' rx='${borderRadius}' x='0.5' y='0.5' width='${cardWidth - 1}' height='${cardHeight - 1}'/>
            </g>
            <g style='isolation: isolate'>
                <g transform='translate(${center}, ${labelY})'>
                    <text x='0' y='50' dy='0.25em' stroke-width='0' text-anchor='middle' fill='${theme.sideLabels}' stroke='none' ${FONT} font-weight='400' font-size='14px' font-style='normal'>
                        ${escapeHTML(message)}
                    </text>
                </g>
                <g transform='translate(${center}, ${heightOffset})'>
                    <path fill='${theme.fire}' d='M0,35.8c-25.2,0-45.7,20.5-45.7,45.7s20.5,45.8,45.7,45.8s45.7-20.5,45.7-45.7S25.2,35.8,0,35.8z M0,122.3c-11.2,0-21.4-4.5-28.8-11.9c-2.9-2.9-5.4-6.3-7.4-10c-3-5.7-4.6-12.1-4.6-18.9c0-22.5,18.3-40.8,40.8-40.8 c10.7,0,20.4,4.1,27.7,10.9c3.8,3.5,6.9,7.7,9.1,12.4c2.6,5.3,4,11.3,4,17.6C40.8,104.1,22.5,122.3,0,122.3z'/>
                    <path fill='${theme.fire}' d='M4.8,93.8c5.4,1.1,10.3,4.2,13.7,8.6l3.9-3c-4.1-5.3-10-9-16.6-10.4c-10.6-2.2-21.7,1.9-28.3,10.4l3.9,3 C-13.1,95.3-3.9,91.9,4.8,93.8z'/>
                    <circle fill='${theme.fire}' cx='-15' cy='71' r='4.9'/>
                    <circle fill='${theme.fire}' cx='15' cy='71' r='4.9'/>
                </g>
            </g>
        </g>
    </svg>
`;
};

/**
 * Strip animations (disable_animations=true).
 *
 * @param {string} svg SVG.
 * @returns {string} Static SVG.
 */
const removeAnimations = (svg) =>
  svg
    .replace(/<style>[\s\S]*?<\/style>/m, "")
    .replace(/opacity: 0;/g, "opacity: 1;")
    .replace(/animation: fadein[^;'"]+/g, "opacity: 1;")
    .replace(/animation: currstreak[^;'"]+/g, "font-size: 28px;");

/**
 * Some renderers ignore 4/8-digit hex: split them into colour + opacity.
 *
 * @param {string} svg SVG.
 * @returns {string} SVG with 6-digit colours.
 */
const convertHexColors = (svg) =>
  svg
    .replace(/(fill|stroke)=['"]transparent['"]/g, "$1='#0000'")
    .replace(
      /(fill|stroke|stop-color)=['"]#([0-9a-fA-F]{4}|[0-9a-fA-F]{8})['"]/g,
      (_, attr, hex) => {
        const full =
          hex.length === 4
            ? hex
                .split("")
                .map((/** @type {string} */ c) => c + c)
                .join("")
            : hex;
        const opacity = parseInt(full.slice(6, 8), 16) / 255;
        const opacityAttr =
          attr === "stop-color" ? "stop-opacity" : `${attr}-opacity`;
        return `${attr}='#${full.slice(0, 6)}' ${opacityAttr}='${opacity}'`;
      },
    );

export {
  renderStreakCard,
  renderStreakError,
  removeAnimations,
  convertHexColors,
  getRequestedTheme,
  normalizeLocaleCode,
  formatPHPDate,
  splitLines,
};
