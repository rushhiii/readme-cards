// @ts-check

import { CustomError } from "../common/error.js";
import { request } from "../common/http.js";
import { logger } from "../common/log.js";
import { retryer } from "../common/retryer.js";

/** Pages of 100 repositories; 10 pages covers anyone but the largest orgs. */
const MAX_PAGES = 10;

const QUERY = `
  query badges($login: String!, $after: String) {
    user(login: $login) {
      followers {
        totalCount
      }
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        privacy: PUBLIC
      ) {
        nodes {
          stargazerCount
          forkCount
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

/**
 * @param {{ login: string, after: string | null }} variables Variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import("axios").AxiosResponse>} Response.
 */
const fetcher = (variables, token) =>
  request({ query: QUERY, variables }, { Authorization: `bearer ${token}` });

/**
 * @typedef {{ stars: number, forks: number, followers: number }} ProfileCounts
 */

/**
 * Stars and forks across a user's public repositories (their forks
 * included, as the GitHub star counter counts them), and their followers.
 *
 * @param {string} login GitHub username.
 * @returns {Promise<ProfileCounts>} Counts.
 */
const fetchProfileCounts = async (login) => {
  let stars = 0;
  let forks = 0;
  let followers = 0;
  /** @type {string | null} */
  let after = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await retryer(fetcher, { login, after });
    const errors = res?.data?.errors;
    if (errors?.length) {
      if (errors[0].type === "NOT_FOUND") {
        throw new CustomError(
          errors[0].message || "Could not find a user with that name.",
          CustomError.USER_NOT_FOUND,
        );
      }
      logger.error(errors);
      throw new CustomError(
        errors[0].message || "GitHub GraphQL error",
        CustomError.GRAPHQL_ERROR,
      );
    }
    const user = res?.data?.data?.user;
    if (!user) {
      throw new CustomError(
        res?.data?.message || "Failed to retrieve the user",
        CustomError.GRAPHQL_ERROR,
      );
    }

    followers = user.followers.totalCount;
    for (const repo of user.repositories.nodes) {
      stars += repo.stargazerCount;
      forks += repo.forkCount;
    }
    if (!user.repositories.pageInfo.hasNextPage) {
      break;
    }
    after = user.repositories.pageInfo.endCursor;
  }

  return { stars, forks, followers };
};

export { fetchProfileCounts };
