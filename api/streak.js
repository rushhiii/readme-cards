// @ts-check

import {
  convertHexColors,
  removeAnimations,
  renderStreakCard,
  renderStreakError,
} from "../src/cards/streak.js";
import { guardAccess } from "../src/common/access.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import { CustomError } from "../src/common/error.js";
import { logger } from "../src/common/log.js";
import { fetchContributionCalendars } from "../src/fetchers/streak.js";
import {
  getContributionDates,
  getContributionStats,
  getWeeklyContributionStats,
  normalizeDays,
} from "../src/streak/stats.js";

/**
 * @param {unknown} value Query value.
 * @returns {string | undefined} First value as a string.
 */
const first = (value) =>
  Array.isArray(value)
    ? String(value[0])
    : value === undefined
      ? undefined
      : String(value);

/**
 * Streak card. Takes `user` (as the original did) or `username`.
 *
 * @param {any} req Request.
 * @param {any} res Response.
 * @returns {Promise<any>} Response.
 */
export default async (req, res) => {
  /** @type {Record<string, string | undefined>} */
  const params = Object.fromEntries(
    Object.entries(req.query || {}).map(([key, value]) => [key, first(value)]),
  );
  const user = (params.user || params.username || "").replace(
    /[^a-zA-Z0-9-]/g,
    "",
  );
  const asJSON = params.type === "json";

  /**
   * @param {string} message Message.
   * @param {number} status HTTP status.
   * @returns {any} Response.
   */
  const fail = (message, status) => {
    setErrorCacheHeaders(res);
    if (asJSON) {
      res.setHeader("Content-Type", "application/json");
      return res.status(status).send(JSON.stringify({ error: message }));
    }
    res.setHeader("Content-Type", "image/svg+xml");
    return res.send(convertHexColors(renderStreakError(message, params)));
  };

  if (!user) {
    return fail("Missing ?user= parameter", 400);
  }

  res.setHeader("Content-Type", asJSON ? "application/json" : "image/svg+xml");
  const access = await guardAccess({
    res,
    id: user,
    type: "username",
    colors: { theme: "default" },
  });
  if (!access.isPassed) {
    return access.result;
  }

  try {
    const startingYear = parseInt(params.starting_year || "", 10) || undefined;
    const calendars = await fetchContributionCalendars(user, { startingYear });
    const contributions = getContributionDates(calendars);
    const stats =
      params.mode === "weekly"
        ? getWeeklyContributionStats(contributions)
        : getContributionStats(
            contributions,
            normalizeDays((params.exclude_days || "").split(",")),
          );

    setCacheHeaders(
      res,
      resolveCacheSeconds({
        requested: parseInt(params.cache_seconds || "", 10),
        def: CACHE_TTL.STREAK_CARD.DEFAULT,
        min: CACHE_TTL.STREAK_CARD.MIN,
        max: CACHE_TTL.STREAK_CARD.MAX,
      }),
    );

    if (asJSON) {
      return res.send(JSON.stringify(stats));
    }
    let svg = convertHexColors(renderStreakCard(stats, params));
    if (params.disable_animations === "true") {
      svg = removeAnimations(svg);
    }
    return res.send(svg);
  } catch (err) {
    const notFound =
      err instanceof CustomError && err.type === CustomError.USER_NOT_FOUND;
    if (!notFound) {
      logger.error(err);
    }
    const message =
      err instanceof CustomError && err.type === CustomError.MAX_RETRY
        ? "GitHub tokens are rate limited or invalid"
        : err instanceof Error
          ? err.message
          : "An unknown error occurred";
    return fail(message, notFound ? 404 : 500);
  }
};
