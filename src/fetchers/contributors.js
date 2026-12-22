// @ts-check
// Data for the contributors card, ported from
// HwangTaehyun/github-repository-contribution-stats (fetchContributorStats.ts,
// fetchAllContributorStats.ts, getContributors.ts) onto the shared token
// rotation. Usernames go in as GraphQL variables, not string interpolation.

import axios from "axios";
import { excludeRepositories } from "../common/envs.js";
import { CustomError } from "../common/error.js";
import { request, REQUEST_TIMEOUT } from "../common/http.js";
import { logger } from "../common/log.js";
import { retryer } from "../common/retryer.js";

const MAX_REPOS_PER_QUERY = 100;
const MAX_SPLIT_DEPTH = 4;

const REPO_FIELDS = `
  owner { avatarUrl }
  url
  name
  nameWithOwner
  stargazerCount
  isPrivate
`;

/**
 * @typedef {{
 *   owner: { avatarUrl: string },
 *   url: string,
 *   name: string,
 *   nameWithOwner: string,
 *   stargazerCount: number,
 *   isPrivate?: boolean,
 *   numOfMyContributions?: number,
 * }} ContributedRepo
 * @typedef {{ name: string, repos: ContributedRepo[] }} ContributorData
 * @typedef {{ from: string, to: string }} TimeRange
 */

/**
 * Run a GraphQL query with token rotation and turn GitHub errors into CustomErrors.
 *
 * @param {string} query Query.
 * @param {Record<string, any>} variables Variables.
 * @returns {Promise<any>} The `data` object.
 */
const graphql = async (query, variables) => {
  const res = await retryer(
    (/** @type {any} */ vars, /** @type {string} */ token) =>
      request({ query, variables: vars }, { Authorization: `bearer ${token}` }),
    variables,
  );
  const errors = res?.data?.errors;
  if (errors?.length) {
    if (errors[0].type === "NOT_FOUND") {
      throw new CustomError(
        errors[0].message || "Could not resolve to a User",
        CustomError.USER_NOT_FOUND,
      );
    }
    logger.error(errors);
    throw new CustomError(
      errors[0].message || "GitHub GraphQL error",
      CustomError.GRAPHQL_ERROR,
    );
  }
  if (!res?.data?.data) {
    throw new CustomError(
      res?.data?.message || "GitHub API request failed",
      CustomError.GRAPHQL_ERROR,
    );
  }
  return res.data.data;
};

/**
 * Repositories the user committed to (GitHub's own list, excludes their repos).
 *
 * @param {string} login GitHub username.
 * @returns {Promise<ContributorData>} Data.
 */
const fetchRecentContributions = async (login) => {
  const data = await graphql(
    `query contributed($login: String!) {
      user(login: $login) {
        name
        repositoriesContributedTo(first: 100, contributionTypes: COMMIT) {
          nodes { ${REPO_FIELDS} }
        }
      }
    }`,
    { login },
  );
  if (!data.user) {
    throw new CustomError("GitHub user not found", CustomError.USER_NOT_FOUND);
  }
  return {
    name: data.user.name || login,
    repos: data.user.repositoriesContributedTo.nodes.filter(Boolean),
  };
};

/**
 * @param {string} login GitHub username.
 * @param {TimeRange} range Time range.
 * @returns {Promise<ContributedRepo[]>} Repos with this range's commit counts.
 */
const fetchRange = async (login, range) => {
  const data = await graphql(
    `query byRepo($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          commitContributionsByRepository(maxRepositories: ${MAX_REPOS_PER_QUERY}) {
            contributions { totalCount }
            repository { ${REPO_FIELDS} }
          }
        }
      }
    }`,
    { login, ...range },
  );
  return data.user.contributionsCollection.commitContributionsByRepository.map(
    (/** @type {any} */ { contributions, repository }) => ({
      ...repository,
      numOfMyContributions: contributions.totalCount,
    }),
  );
};

/**
 * Split a range into halves (6+ months) or months (2-5 months).
 *
 * @param {TimeRange} range Range.
 * @returns {TimeRange[]} Sub-ranges, or the range itself if it can't split.
 */
const splitTimeRange = (range) => {
  const from = new Date(range.from);
  const to = new Date(range.to);
  const months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth());

  const monthStart = (/** @type {Date} */ d, /** @type {number} */ add) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + add, 1));
  const endBefore = (/** @type {Date} */ d) => new Date(d.getTime() - 1);

  if (months >= 6) {
    const mid = monthStart(from, Math.floor(months / 2));
    return [
      { from: range.from, to: endBefore(mid).toISOString() },
      { from: mid.toISOString(), to: range.to },
    ];
  }
  if (months >= 2) {
    const ranges = [];
    for (let start = from; start < to; start = monthStart(start, 1)) {
      const next = monthStart(start, 1);
      ranges.push({
        from: start.toISOString(),
        to: next > to ? range.to : endBefore(next).toISOString(),
      });
    }
    return ranges;
  }
  return [range];
};

/**
 * Fetch a range, splitting it while it hits the 100-repository cap.
 *
 * @param {string} login GitHub username.
 * @param {TimeRange} range Range.
 * @param {number} depth Recursion depth.
 * @returns {Promise<ContributedRepo[]>} Repos.
 */
const fetchRangeWithSplitting = async (login, range, depth = 0) => {
  const repos = await fetchRange(login, range);
  if (repos.length < MAX_REPOS_PER_QUERY || depth >= MAX_SPLIT_DEPTH) {
    return repos;
  }
  const parts = splitTimeRange(range);
  if (parts.length === 1) {
    return repos;
  }
  const nested = await Promise.all(
    parts.map((part) => fetchRangeWithSplitting(login, part, depth + 1)),
  );
  return nested.flat();
};

/**
 * Commit contributions across every contribution year, summed per repository.
 * Includes the user's own repositories.
 *
 * @param {string} login GitHub username.
 * @returns {Promise<ContributorData>} Data.
 */
const fetchAllYearsContributions = async (login) => {
  const data = await graphql(
    `
      query years($login: String!) {
        user(login: $login) {
          name
          contributionsCollection {
            contributionYears
          }
        }
      }
    `,
    { login },
  );
  if (!data.user) {
    throw new CustomError("GitHub user not found", CustomError.USER_NOT_FOUND);
  }
  const years = data.user.contributionsCollection.contributionYears;
  const yearly = await Promise.all(
    years.map((/** @type {number} */ year) =>
      fetchRangeWithSplitting(login, {
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      }),
    ),
  );

  /** @type {Map<string, ContributedRepo>} */
  const byRepo = new Map();
  for (const repo of yearly.flat()) {
    const seen = byRepo.get(repo.nameWithOwner);
    if (seen) {
      seen.numOfMyContributions =
        (seen.numOfMyContributions || 0) + (repo.numOfMyContributions || 0);
    } else {
      byRepo.set(repo.nameWithOwner, { ...repo });
    }
  }
  return { name: data.user.name || login, repos: [...byRepo.values()] };
};

/**
 * Public repositories only: the token may see private ones, but cards are
 * public. Repositories in EXCLUDE_REPO are left out too.
 *
 * @param {string} login GitHub username.
 * @param {{ combineAll?: boolean }} [options] Options.
 * @returns {Promise<ContributorData>} Data.
 */
const fetchContributorData = async (login, options = {}) => {
  const { name, repos } = options.combineAll
    ? await fetchAllYearsContributions(login)
    : await fetchRecentContributions(login);
  return {
    name,
    repos: repos.filter(
      (repo) => !repo.isPrivate && !excludeRepositories.includes(repo.name),
    ),
  };
};

/**
 * First page of a repository's contributors (REST), [] on failure.
 *
 * @param {string} nameWithOwner owner/repo.
 * @returns {Promise<{ login: string, contributions: number, type: string }[]>} Contributors.
 */
const fetchRepoContributors = async (nameWithOwner) => {
  try {
    const res = await axios.get(
      `https://api.github.com/repos/${nameWithOwner}/contributors`,
      {
        params: { per_page: 100 },
        headers: process.env.PAT_1
          ? { Authorization: `token ${process.env.PAT_1}` }
          : {},
        timeout: REQUEST_TIMEOUT,
      },
    );
    return Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    logger.error(err);
    return [];
  }
};

/**
 * Download an avatar as a data URI so it renders inside GitHub's image proxy.
 *
 * @param {string} avatarUrl Avatar URL.
 * @returns {Promise<string>} Data URI, or "" on failure.
 */
const fetchAvatar = async (avatarUrl) => {
  try {
    const url = new URL(avatarUrl);
    url.searchParams.set("s", "50");
    const res = await axios.get(url.toString(), {
      responseType: "arraybuffer",
      timeout: REQUEST_TIMEOUT,
    });
    const type = res.headers["content-type"] || "image/png";
    return `data:${type};base64,${Buffer.from(res.data).toString("base64")}`;
  } catch (err) {
    logger.error(err);
    return "";
  }
};

export {
  fetchContributorData,
  fetchRepoContributors,
  fetchAvatar,
  splitTimeRange,
};
