// @ts-check

import { excludeRepositories } from "../common/envs.js";
import { CustomError } from "../common/error.js";
import { request } from "../common/http.js";
import { retryer } from "../common/retryer.js";

/** Repositories listed when none are named. */
const DEFAULT_REPOS = 4;

/**
 * @typedef {{ name: string }} TerminalRepo
 * @typedef {{ name: string, bio: string, site: string, repos: TerminalRepo[] }} TerminalData
 */

const QUERY = `
  fragment Repo on Repository {
    name
    isPrivate
    owner { login }
  }
  query terminal($login: String!) {
    user(login: $login) {
      name
      bio
      websiteUrl
      pinnedItems(first: 6, types: REPOSITORY) { nodes { ...Repo } }
      repositories(
        first: 20
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) { nodes { ...Repo } }
    }
  }`;

/**
 * @param {Record<string, string>} variables Variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import("axios").AxiosResponse>} Response.
 */
const fetcher = (variables, token) =>
  request({ query: QUERY, variables }, { Authorization: `bearer ${token}` });

/**
 * What the terminal card prints: a user's bio, site and public repositories.
 *
 * @param {string} login GitHub username.
 * @param {string[]} named Repositories to list; empty means the user's pinned
 *   ones, or the most starred when nothing is pinned.
 * @returns {Promise<TerminalData>} Data.
 */
const fetchTerminal = async (login, named = []) => {
  const res = await retryer(fetcher, { login });
  const user = res?.data?.data?.user;
  if (!user) {
    const error = res?.data?.errors?.[0];
    throw new CustomError(
      error?.message || res?.data?.message || "Failed to retrieve the user",
      error?.type === "NOT_FOUND"
        ? CustomError.USER_NOT_FOUND
        : CustomError.GRAPHQL_ERROR,
    );
  }

  /** @type {TerminalRepo[]} */
  let repos;
  if (named.length) {
    repos = named.map((name) => ({ name }));
  } else {
    const own = (/** @type {any} */ repo) =>
      repo &&
      !repo.isPrivate &&
      repo.owner.login.toLowerCase() === login.toLowerCase() &&
      !excludeRepositories.includes(repo.name);
    const pinned = user.pinnedItems.nodes.filter(own);
    const shown = pinned.length ? pinned : user.repositories.nodes.filter(own);
    repos = shown.slice(0, DEFAULT_REPOS).map(({ name }) => ({ name }));
  }

  return {
    name: user.name || login,
    bio: user.bio || "",
    site: user.websiteUrl || "",
    repos,
  };
};

export { fetchTerminal };
