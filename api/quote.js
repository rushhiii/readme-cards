// @ts-check

import { renderQuoteCard } from "../src/cards/quote.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import { logger } from "../src/common/log.js";
import { renderError } from "../src/common/render.js";
import { fetchQuote } from "../src/fetchers/quote.js";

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
 * Dev quote card. Takes the usual card colours, and the original service's
 * names too (`quoteColor`, `authorColor`, `symbolColor`, `backgroundColor`,
 * `borderColor`), so its URLs only need a new host.
 *
 * @param {any} req Request.
 * @param {any} res Response.
 * @returns {Promise<any>} Response.
 */
export default async (req, res) => {
  /** @type {Record<string, string | undefined>} */
  const q = Object.fromEntries(
    Object.entries(req.query || {}).map(([key, value]) => [key, first(value)]),
  );
  const strip = (/** @type {string | undefined} */ v) =>
    v ? v.replace(/^#/, "") : undefined;
  const options = {
    type: q.type,
    theme: q.theme,
    title_color: strip(q.title_color ?? q.quoteColor),
    text_color: strip(q.text_color ?? q.authorColor),
    icon_color: strip(q.icon_color ?? q.symbolColor),
    bg_color: strip(q.bg_color ?? q.backgroundColor),
    border_color: strip(q.border_color ?? q.borderColor),
    hide_border: q.hide_border === "true",
    border_radius: q.border_radius ? parseFloat(q.border_radius) : undefined,
    disable_animations: q.disable_animations === "true",
  };

  res.setHeader("Content-Type", "image/svg+xml");
  try {
    const quote = await fetchQuote();
    setCacheHeaders(
      res,
      resolveCacheSeconds({
        requested: parseInt(q.cache_seconds || "", 10),
        def: CACHE_TTL.QUOTE.DEFAULT,
        min: CACHE_TTL.QUOTE.MIN,
        max: CACHE_TTL.QUOTE.MAX,
      }),
    );
    return res.send(renderQuoteCard(quote, options));
  } catch (err) {
    logger.error(err);
    setErrorCacheHeaders(res);
    return res.status(500).send(
      renderError({
        message: "Could not load a quote",
        secondaryMessage: "The quote list did not respond; try again soon.",
        renderOptions: {
          title_color: options.title_color,
          text_color: options.text_color,
          bg_color: options.bg_color,
          border_color: options.border_color,
          theme: options.theme,
        },
      }),
    );
  }
};
