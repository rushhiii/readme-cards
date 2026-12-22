// @ts-check

import { parseColor, renderBadge } from "../src/badges/render.js";
import { countView, peekViews } from "../src/badges/views.js";
import {
  CACHE_TTL,
  disableCaching,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import { guardAccess } from "../src/common/access.js";
import { CustomError } from "../src/common/error.js";
import { kFormatter } from "../src/common/fmt.js";
import { logger } from "../src/common/log.js";
import { fetchProfileCounts } from "../src/fetchers/badges.js";

/** What each `type=` counts, with its default label and icon. */
const TYPES = {
  stars: { label: "Stars", logo: "star" },
  forks: { label: "Forks", logo: "fork" },
  followers: { label: "Followers", logo: "person-add" },
  views: { label: "Profile Views", logo: "" },
};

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
 * @param {number} count Count.
 * @param {boolean} abbreviated Shorten thousands to "4.6K".
 * @returns {string} Formatted count.
 */
const formatCount = (count, abbreviated) =>
  abbreviated ? String(kFormatter(count)) : count.toLocaleString("en-US");

/**
 * Badge for a GitHub user: `type=stars|forks|followers|views`.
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
  const username = (params.username || params.user || "").replace(
    /[^a-zA-Z0-9-]/g,
    "",
  );
  const type = /** @type {keyof typeof TYPES} */ (
    (params.type || "").toLowerCase()
  );
  const spec = TYPES[type];
  const label = params.label ?? spec?.label ?? "";
  const logo = params.logo === "none" ? "" : params.logo || spec?.logo || "";
  const style = {
    label,
    logo,
    labelColor: parseColor(params.labelColor ?? params.label_color, "#555555"),
    color: parseColor(params.color, "#000000"),
    logoColor: params.logoColor ? parseColor(params.logoColor, "") : undefined,
  };

  res.setHeader("Content-Type", "image/svg+xml");

  /**
   * @param {string} message Short error.
   * @param {number} status HTTP status.
   * @returns {any} Response.
   */
  const fail = (message, status) => {
    setErrorCacheHeaders(res);
    return res
      .status(status)
      .send(renderBadge({ ...style, message, color: "#e05d44" }));
  };

  if (!username) {
    return fail("missing username", 400);
  }
  if (!spec) {
    return fail("unknown type", 400);
  }

  const access = await guardAccess({
    res,
    id: username,
    type: "username",
    colors: { theme: "default" },
  });
  if (!access.isPassed) {
    return access.result;
  }

  const abbreviated = params.abbreviated === "true";

  try {
    if (type === "views") {
      // count=false shows the total without counting, for previews.
      const views =
        params.count === "false"
          ? await peekViews(username)
          : await countView(username);
      // Every request is a view, so nothing may cache the badge.
      disableCaching(res);
      return res.send(
        renderBadge({ ...style, message: formatCount(views, abbreviated) }),
      );
    }

    const counts = await fetchProfileCounts(username);
    setCacheHeaders(
      res,
      resolveCacheSeconds({
        requested: parseInt(params.cache_seconds || "", 10),
        def: CACHE_TTL.BADGE.DEFAULT,
        min: CACHE_TTL.BADGE.MIN,
        max: CACHE_TTL.BADGE.MAX,
      }),
    );
    return res.send(
      renderBadge({
        ...style,
        message: formatCount(counts[type], abbreviated),
      }),
    );
  } catch (err) {
    const notFound =
      err instanceof CustomError && err.type === CustomError.USER_NOT_FOUND;
    if (!notFound) {
      logger.error(err);
    }
    if (notFound) {
      return fail("user not found", 404);
    }
    if (
      type === "views" &&
      err instanceof Error &&
      /Upstash/.test(err.message)
    ) {
      return fail("no database", 503);
    }
    return fail("unavailable", 500);
  }
};
