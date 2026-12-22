// @ts-check
// Profile view counter on Upstash Redis, through its REST API. Connect an
// Upstash Redis database to the Vercel project and it sets KV_REST_API_URL
// and KV_REST_API_TOKEN; UPSTASH_REDIS_REST_URL and _TOKEN also work.

import axios from "axios";

const TIMEOUT = 3000;

/**
 * The first time a username is counted, its count starts from the total
 * komarev.com already shows, so moving a badge here keeps its history.
 */
const KOMAREV = "https://komarev.com/ghpvc/";

/**
 * @returns {{ url: string, token: string } | null} Credentials, if set.
 */
const credentials = () => {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  return url && token ? { url, token } : null;
};

/**
 * @param {{ url: string, token: string }} creds Credentials.
 * @param {(string | number)[]} command Redis command.
 * @returns {Promise<any>} The command's result.
 */
const run = async ({ url, token }, command) => {
  const res = await axios.post(url, command, {
    headers: { Authorization: `Bearer ${token}` },
    timeout: TIMEOUT,
  });
  return res.data.result;
};

/**
 * The total komarev.com shows for a username, or 0 if it can't be read.
 *
 * @param {string} login GitHub username.
 * @returns {Promise<number>} Count.
 */
const komarevCount = async (login) => {
  try {
    // for-the-badge is the style that carries an aria-label with the count.
    const res = await axios.get(KOMAREV, {
      params: { username: login, style: "for-the-badge" },
      timeout: TIMEOUT,
      responseType: "text",
    });
    const svg = String(res.data);
    const label = /aria-label="[^"]*?:\s*([\d,]+)"/.exec(svg);
    const texts = [...svg.matchAll(/>\s*([\d,]+)\s*<\/text>/g)];
    const raw = label?.[1] ?? texts[texts.length - 1]?.[1] ?? "";
    return parseInt(raw.replace(/,/g, ""), 10) || 0;
  } catch {
    return 0;
  }
};

/**
 * Counts this low may still be waiting for their komarev.com import, so
 * established counters skip the check and spend one command per view.
 */
const IMPORT_WINDOW = 100;

/**
 * Count one view and return the new total.
 *
 * @param {string} login GitHub username.
 * @returns {Promise<number>} Views so far, this one included.
 */
const countView = async (login) => {
  const creds = credentials();
  if (!creds) {
    throw new Error("Views need an Upstash Redis database");
  }
  const name = login.toLowerCase();
  const key = `views:${name}`;
  const count = Number(await run(creds, ["INCR", key]));
  if (count > IMPORT_WINDOW) {
    return count;
  }
  // Import the old total once per username, whichever request gets here first.
  const first = await run(creds, ["SET", `views-imported:${name}`, "1", "NX"]);
  if (first !== "OK") {
    return count;
  }
  const previous = await komarevCount(login);
  return previous > 0
    ? Number(await run(creds, ["INCRBY", key, previous]))
    : count;
};

/**
 * The total so far without counting a view, for previews.
 *
 * @param {string} login GitHub username.
 * @returns {Promise<number>} Views so far.
 */
const peekViews = async (login) => {
  const creds = credentials();
  if (!creds) {
    throw new Error("Views need an Upstash Redis database");
  }
  return Number(await run(creds, ["GET", `views:${login.toLowerCase()}`])) || 0;
};

export { countView, peekViews, komarevCount, credentials };
