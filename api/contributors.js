// @ts-check

import {
  calculateContributionRank,
  renderContributorsCard,
  sortRows,
  toRows,
} from "../src/cards/contributors.js";
import { guardAccess } from "../src/common/access.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import { retrieveSecondaryMessage } from "../src/common/error.js";
import { parseArray, parseBoolean } from "../src/common/ops.js";
import { renderError } from "../src/common/render.js";
import {
  fetchAvatar,
  fetchContributorData,
  fetchRepoContributors,
} from "../src/fetchers/contributors.js";

/**
 * Run an async mapper with limited concurrency, keeping order.
 *
 * @template T, R
 * @param {T[]} items Items.
 * @param {number} limit Concurrency.
 * @param {(item: T) => Promise<R>} fn Mapper.
 * @returns {Promise<R[]>} Results.
 */
const mapLimit = async (items, limit, fn) => {
  /** @type {R[]} */
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return out;
};

/**
 * Repositories-contributed-to card. Same parameters as
 * github-repository-contribution-stats.
 *
 * @param {any} req Request.
 * @param {any} res Response.
 * @returns {Promise<any>} Response.
 */
export default async (req, res) => {
  const {
    username,
    hide,
    hide_title,
    hide_border,
    hide_contributor_rank,
    order_by,
    line_height,
    title_color,
    icon_color,
    text_color,
    bg_color,
    custom_title,
    border_radius,
    border_color,
    theme,
    cache_seconds,
    locale,
    combine_all_yearly_contributions,
    limit,
    disable_animations,
  } = req.query;
  res.setHeader("Content-Type", "image/svg+xml");

  const colors = { title_color, text_color, bg_color, border_color, theme };
  const access = await guardAccess({
    res,
    id: username,
    type: "username",
    colors,
  });
  if (!access.isPassed) {
    return access.result;
  }
  if (!username) {
    setErrorCacheHeaders(res);
    return res.send(
      renderError({
        message: "Missing username",
        secondaryMessage: "Add ?username=YOUR_GITHUB_USERNAME",
        renderOptions: { ...colors, show_repo_link: false },
      }),
    );
  }

  try {
    const withContributorRank = parseBoolean(hide_contributor_rank) === false;
    const data = await fetchContributorData(username, {
      combineAll: parseBoolean(combine_all_yearly_contributions) === true,
    });

    let rows = toRows(data.repos, { hide: parseArray(hide) });
    const max = parseInt(limit, 10) || -1;
    if (withContributorRank) {
      // Sorting by contribution rank needs every rank before limiting.
      const pool =
        order_by === "contributions" ? rows : sortRows(rows, { limit: max });
      const ranked = await mapLimit(pool, 4, async (row) => ({
        ...row,
        contributionRank: calculateContributionRank(
          await fetchRepoContributors(row.nameWithOwner),
          row.contributions || 0,
        ),
      }));
      rows = ranked;
    }
    rows = sortRows(rows, { order_by, limit: max });

    const avatars = new Map();
    await mapLimit(
      [...new Set(rows.map((row) => row.avatarUrl))],
      6,
      async (url) => {
        avatars.set(url, await fetchAvatar(url));
      },
    );
    rows = rows.map((row) => ({
      ...row,
      imageBase64: avatars.get(row.avatarUrl),
    }));

    setCacheHeaders(
      res,
      resolveCacheSeconds({
        requested: parseInt(cache_seconds, 10),
        def: CACHE_TTL.CONTRIBUTORS_CARD.DEFAULT,
        min: CACHE_TTL.CONTRIBUTORS_CARD.MIN,
        max: CACHE_TTL.CONTRIBUTORS_CARD.MAX,
      }),
    );

    return res.send(
      renderContributorsCard(data.name, rows, {
        hide_title: parseBoolean(hide_title),
        hide_border: parseBoolean(hide_border),
        hide_contributor_rank: !withContributorRank,
        line_height,
        title_color,
        icon_color,
        text_color,
        bg_color,
        custom_title,
        border_radius,
        border_color,
        theme,
        locale: locale ? String(locale).toLowerCase() : null,
        disable_animations: parseBoolean(disable_animations),
      }),
    );
  } catch (err) {
    setErrorCacheHeaders(res);
    return res.send(
      renderError({
        message:
          err instanceof Error ? err.message : "An unknown error occurred",
        secondaryMessage:
          err instanceof Error ? retrieveSecondaryMessage(err) : undefined,
        renderOptions: { ...colors, show_repo_link: false },
      }),
    );
  }
};
