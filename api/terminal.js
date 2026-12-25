// @ts-check

import { renderTerminalCard, terminalTarget } from "../src/cards/terminal.js";
import { guardAccess } from "../src/common/access.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import {
  MissingParamError,
  retrieveSecondaryMessage,
} from "../src/common/error.js";
import { parseBoolean } from "../src/common/ops.js";
import { renderError } from "../src/common/render.js";
import { fetchTerminal } from "../src/fetchers/terminal.js";

const MAX_REPOS = 6;
const REPO_NAME = /^[\w.-]{1,100}$/;

/**
 * A looping terminal with a user's bio, projects and site. With `open=`, the
 * same address is the link around the image: a browser adds the click's
 * position ("?x,y", because of `ismap`) and is sent to what was clicked.
 *
 * @param {any} req Request.
 * @param {any} res Response.
 * @returns {Promise<any>} Response.
 */
export default async (req, res) => {
  /** @type {Record<string, string | undefined>} */
  const params = Object.fromEntries(
    Object.entries(req.query || {}).map(([key, value]) => [
      key,
      String(Array.isArray(value) ? value[0] : value),
    ]),
  );
  const { theme, title_color, text_color, icon_color, bg_color, border_color } =
    params;
  const colors = { title_color, text_color, bg_color, border_color, theme };
  const username = (params.username || params.user || "").replace(
    /[^a-zA-Z0-9-]/g,
    "",
  );

  res.setHeader("Content-Type", "image/svg+xml");

  /**
   * @param {string} message Error.
   * @param {string} secondaryMessage Detail.
   * @returns {any} Response.
   */
  const fail = (message, secondaryMessage) => {
    setErrorCacheHeaders(res);
    return res.send(
      renderError({
        message,
        secondaryMessage,
        renderOptions: { ...colors, show_repo_link: false },
      }),
    );
  };

  if (!username) {
    const err = new MissingParamError(["username"]);
    return fail(err.message, retrieveSecondaryMessage(err) || "");
  }

  const access = await guardAccess({
    res,
    id: username,
    type: "username",
    colors,
  });
  if (!access.isPassed) {
    return access.result;
  }

  // repos=name or name:label, comma-separated.
  const entries = (params.repos || "")
    .split(",")
    .map((entry) => {
      const [name, ...label] = entry.trim().split(":");
      return { name, label: label.join(":") };
    })
    .filter(({ name }) => REPO_NAME.test(name))
    .slice(0, MAX_REPOS);

  try {
    const data = await fetchTerminal(
      username,
      entries.map(({ name }) => name),
    );
    const labels = entries.map(({ label }) => label);
    const shown = {
      ...data,
      bio: params.bio ?? data.bio,
      site: params.site ?? data.site,
    };

    if (params.open !== undefined) {
      const [x, y] = (/(\d+),(\d+)$/.exec(params.open) || [])
        .slice(1)
        .map(Number);
      const target = terminalTarget(shown, labels, x, y);
      const profile = `https://github.com/${username}`;
      // Only ever the site on the GitHub profile: following `site=` would let
      // anyone use this deployment to disguise a link.
      const site = /^https?:\/\//i.test(data.site)
        ? data.site
        : data.site && `https://${data.site}`;
      res.setHeader("Cache-Control", "no-store");
      return res.redirect(
        302,
        target.repo
          ? `${profile}/${target.repo}`
          : (target.site && site) || profile,
      );
    }

    const radius = parseFloat(params.border_radius || "");
    const svg = renderTerminalCard(shown, {
      username,
      labels,
      theme,
      title_color,
      text_color,
      icon_color,
      bg_color,
      border_color,
      border_radius: isNaN(radius) ? undefined : radius,
      hide_border: parseBoolean(params.hide_border),
      disable_animations: parseBoolean(params.disable_animations),
    });
    setCacheHeaders(
      res,
      resolveCacheSeconds({
        requested: parseInt(params.cache_seconds || "", 10),
        def: CACHE_TTL.TERMINAL_CARD.DEFAULT,
        min: CACHE_TTL.TERMINAL_CARD.MIN,
        max: CACHE_TTL.TERMINAL_CARD.MAX,
      }),
    );
    return res.send(svg);
  } catch (err) {
    const error = err instanceof Error ? err : new Error("Unknown error");
    return fail(error.message, retrieveSecondaryMessage(error) || "");
  }
};
