// @ts-check
// Contributors card, ported from HwangTaehyun/github-repository-contribution-stats
// (src/cards/stats-card.ts, calculateRank.ts, calculateContributionRank.ts).

import { getCardColors } from "../common/color.js";
import { I18n } from "../common/I18n.js";
import { clampValue } from "../common/ops.js";
import { flexLayout, measureText } from "../common/render.js";
import { encodeHTML } from "../common/html.js";
import { Card } from "../contributors/Card.js";
import { getStyles } from "../contributors/styles.js";
import { statCardLocales } from "../contributors/translations.js";

/** @typedef {"S+" | "S" | "A+" | "A" | "B+" | "B"} Rank */

const RANK_ORDER = { "S+": 5, S: 4, "A+": 3, A: 2, "B+": 1, B: 0 };

/**
 * Repository rank from its stars.
 *
 * @param {number} stars Stargazers.
 * @returns {Rank} Rank.
 */
const calculateRank = (stars) => {
  if (stars >= 10000) {
    return "S+";
  }
  if (stars >= 1000) {
    return "S";
  }
  if (stars >= 500) {
    return "A+";
  }
  if (stars >= 100) {
    return "A";
  }
  if (stars >= 50) {
    return "B+";
  }
  return "B";
};

/**
 * The user's standing among a repository's (human) contributors.
 *
 * @param {{ contributions: number, type: string }[]} contributors Contributors.
 * @param {number} mine The user's contribution count.
 * @returns {Rank} Rank.
 */
const calculateContributionRank = (contributors, mine) => {
  const users = contributors.filter((c) => c.type === "User");
  if (users.length === 0) {
    return "B";
  }
  const ahead = users.filter((c) => c.contributions > mine).length;
  const percentile = ((users.length - ahead) / users.length) * 100;
  if (percentile >= 90) {
    return "S+";
  }
  if (percentile >= 80) {
    return "S";
  }
  if (percentile >= 70) {
    return "A+";
  }
  if (percentile >= 60) {
    return "A";
  }
  if (percentile >= 50) {
    return "B+";
  }
  return "B";
};

/**
 * @typedef {{
 *   name: string,
 *   nameWithOwner: string,
 *   url: string,
 *   stars: number,
 *   avatarUrl: string,
 *   contributions?: number,
 *   rank: Rank,
 *   contributionRank?: Rank,
 *   imageBase64?: string,
 * }} ContributorRow
 */

/**
 * Turn fetched repos into rows: rank, hide by rank, sort and limit.
 * Contribution ranks (if wanted) must already be on the rows to sort by them.
 *
 * @param {import("../fetchers/contributors.js").ContributedRepo[]} repos Repos.
 * @param {{ hide?: string[] }} options Options.
 * @returns {ContributorRow[]} Rows, unsorted.
 */
const toRows = (repos, { hide = [] } = {}) =>
  repos
    .map((repo) => ({
      name: repo.name,
      nameWithOwner: repo.nameWithOwner,
      url: repo.url,
      stars: repo.stargazerCount,
      avatarUrl: repo.owner.avatarUrl,
      contributions: repo.numOfMyContributions,
      rank: calculateRank(repo.stargazerCount),
    }))
    .filter((row) => !hide.includes(row.rank));

/**
 * Sort and limit rows. `contributions` sorts by contribution rank when present,
 * otherwise by the user's commit count; ties fall back to stars.
 *
 * @param {ContributorRow[]} rows Rows.
 * @param {{ order_by?: string, limit?: number }} options Options.
 * @returns {ContributorRow[]} Sorted rows.
 */
const sortRows = (rows, { order_by = "stars", limit = -1 } = {}) => {
  const byStars = (
    /** @type {ContributorRow} */ a,
    /** @type {ContributorRow} */ b,
  ) => b.stars - a.stars;
  const byContribution = (
    /** @type {ContributorRow} */ a,
    /** @type {ContributorRow} */ b,
  ) =>
    a.contributionRank && b.contributionRank
      ? RANK_ORDER[b.contributionRank] - RANK_ORDER[a.contributionRank]
      : (b.contributions || 0) - (a.contributions || 0);
  const sorted = [...rows].sort((a, b) =>
    order_by === "contributions"
      ? byContribution(a, b) || byStars(a, b)
      : byStars(a, b),
  );
  return limit > 0 ? sorted.slice(0, limit) : sorted;
};

/**
 * @param {string} rank Rank.
 * @returns {string} Rank text, nudged left when it has a "+".
 */
const rankText = (rank) =>
  `<text x="${rank.includes("+") ? 4 : 7.2}" y="18.5">
        ${rank}
       </text>`;

/**
 * @param {ContributorRow & { index: number }} row Row.
 * @returns {string} SVG for one row.
 */
const createTextNode = ({
  imageBase64,
  name,
  rank,
  contributionRank,
  index,
}) => {
  const staggerDelay = (index + 3) * 150;
  let offset = clampValue(measureText(name, 18), 230, 400);
  offset += offset === 230 ? 5 : 15;
  const circle = (/** @type {number} */ x, /** @type {string} */ value) => `
    <g data-testid="rank-circle" transform="translate(${x}, 0)">
      <circle class="rank-circle-rim" cx="12.5" cy="12.5" r="14" />
      <g class="rank-text">${rankText(value)}</g>
    </g>`;
  const ranks = contributionRank
    ? circle(offset, contributionRank) + circle(offset + 50, rank)
    : circle(offset, rank);

  return `
    <g class="stagger" style="animation-delay: ${staggerDelay}ms" transform="translate(25, 0)">
      <defs>
        <clipPath id="myCircle">
          <circle cx="12.5" cy="12.5" r="12.5" fill="#FFFFFF" />
        </clipPath>
      </defs>
      ${imageBase64 ? `<image xlink:href="${imageBase64}" width="25" height="25" clip-path="url(#myCircle)"/>` : ""}
      <g transform="translate(30,16)">
        <text class="stat bold">${encodeHTML(name)}</text>
      </g>
      ${ranks}
    </g>
  `;
};

/**
 * @typedef {{
 *   hide_title?: boolean,
 *   hide_border?: boolean,
 *   hide_contributor_rank?: boolean,
 *   line_height?: number | string,
 *   title_color?: string,
 *   icon_color?: string,
 *   text_color?: string,
 *   bg_color?: string,
 *   border_color?: string,
 *   border_radius?: number | string,
 *   custom_title?: string,
 *   theme?: string,
 *   locale?: string | null,
 *   disable_animations?: boolean,
 * }} ContributorsCardOptions
 */

/**
 * Render the contributors card.
 *
 * @param {string} name Display name for the title.
 * @param {ContributorRow[]} rows Sorted, limited rows with avatars.
 * @param {ContributorsCardOptions} options Options.
 * @returns {string} SVG.
 */
const renderContributorsCard = (name, rows, options = {}) => {
  const {
    line_height = 25,
    hide_title = false,
    hide_border = false,
    hide_contributor_rank = true,
    title_color,
    icon_color,
    text_color,
    bg_color,
    border_radius,
    border_color,
    custom_title,
    theme = "default",
    locale,
    disable_animations = false,
  } = options;

  const lheight = parseInt(String(line_height), 10) || 25;
  const { titleColor, textColor, iconColor, bgColor, borderColor } =
    getCardColors({
      title_color,
      icon_color,
      text_color,
      bg_color,
      border_color,
      ring_color: undefined,
      theme,
    });

  const apostrophe = ["x", "s"].includes(name.slice(-1).toLowerCase())
    ? ""
    : "s";
  const i18n = new I18n({
    locale: locale || "en",
    translations: statCardLocales({ name, apostrophe }),
  });

  const items = rows.map((row, index) =>
    createTextNode({
      ...row,
      contributionRank: hide_contributor_rank
        ? undefined
        : row.contributionRank,
      index,
    }),
  );

  const distanceY = 8;
  const height = Math.max(
    30 + 45 + (items.length + 1) * (lheight + distanceY),
    150,
  );
  const radius = parseFloat(String(border_radius));

  const card = new Card({
    customTitle: custom_title,
    defaultTitle: i18n.t("statcard.title"),
    titlePrefixIcon: "",
    width: 495,
    height,
    border_radius: Number.isFinite(radius) ? radius : 4.5,
    colors: { titleColor, textColor, iconColor, bgColor, borderColor },
  });
  card.setHideContributorRank(hide_contributor_rank);
  card.setHideBorder(hide_border);
  card.setHideTitle(hide_title);
  card.setCSS(
    getStyles({
      titleColor,
      textColor,
      iconColor,
      show_icons: true,
      progress: true,
    }),
  );
  if (disable_animations) {
    card.disableAnimations();
  }
  card.setAccessibilityLabel({
    title: `${encodeHTML(name)}'s contributed repositories`,
    desc: rows.map((row) => `${row.nameWithOwner} (${row.rank})`).join(", "),
  });

  return card.render(`
    <svg overflow="visible">
      ${flexLayout({
        items,
        gap: lheight + distanceY,
        direction: "column",
      }).join("")}
    </svg>
  `);
};

export {
  calculateRank,
  calculateContributionRank,
  toRows,
  sortRows,
  renderContributorsCard,
};
