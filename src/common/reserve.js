// @ts-check
// Keeps half of each GitHub rate limit for the deployment's owner, so other
// people's cards can never use up the token the owner's cards need.

import axios from "axios";
import { logger } from "./log.js";

const RESERVED_SHARE = 0.5;
const CHECK_EVERY_MS = 15 * 1000;
const TIMEOUT = 3000;
const RESOURCES = ["graphql", "core", "search"];

/** @type {{ at: number, result: Promise<boolean> } | null} */
let lastCheck = null;

/**
 * @returns {string[]} Lowercase usernames from OWNER, or the Vercel project's
 * repository owner.
 */
const owners = () =>
  (process.env.OWNER || process.env.VERCEL_GIT_REPO_OWNER || "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

/**
 * Reading /rate_limit does not count against the limit.
 *
 * @param {string} token GitHub token.
 * @returns {Promise<boolean>} Whether every resource is above the owner's share.
 */
const hasRoom = async (token) => {
  const { data } = await axios.get("https://api.github.com/rate_limit", {
    headers: { Authorization: `bearer ${token}` },
    timeout: TIMEOUT,
  });
  return RESOURCES.every((name) => {
    const { limit, remaining } = data.resources[name];
    return remaining > limit * RESERVED_SHARE;
  });
};

/**
 * @returns {Promise<boolean>} Whether any token has room for guests. True when
 * no limit can be read, so the card's own request reports the problem.
 */
const checkTokens = async () => {
  const tokens = Object.keys(process.env)
    .filter((key) => /^PAT_\d+$/.test(key))
    .map((key) => process.env[key] || "");
  const checks = await Promise.allSettled(tokens.map(hasRoom));
  const read = checks.filter((check) => check.status === "fulfilled");
  if (!read.length) {
    logger.error("Could not read the GitHub rate limit");
    return true;
  }
  return read.some((check) => check.value);
};

/**
 * @param {string} id Username or gist ID.
 * @param {"username"|"gist"|"wakatime"} type Identifier type.
 * @returns {Promise<boolean>} Whether the request may use the tokens.
 */
const mayUseTokens = async (id, type) => {
  const names = owners();
  if (!id || !names.length || type === "wakatime") {
    return true;
  }
  if (type === "username" && names.includes(String(id).toLowerCase())) {
    return true;
  }
  if (!lastCheck || Date.now() - lastCheck.at > CHECK_EVERY_MS) {
    lastCheck = { at: Date.now(), result: checkTokens() };
  }
  return lastCheck.result;
};

/** Forget the last check, for tests. */
const resetReserveCache = () => {
  lastCheck = null;
};

export { mayUseTokens, resetReserveCache };
