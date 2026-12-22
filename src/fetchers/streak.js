// @ts-check

import { CustomError } from "../common/error.js";
import { request } from "../common/http.js";
import { logger } from "../common/log.js";
import { retryer } from "../common/retryer.js";

/** Git was released in 2005; earlier years only matter for backdated commits. */
const GIT_FIRST_YEAR = 2005;

const QUERY = `
  query streak($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      createdAt
      contributionsCollection(from: $from, to: $to) {
        contributionYears
        contributionCalendar {
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
    }
  }
`;

/**
 * @param {{ login: string, year: number }} variables Variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import("axios").AxiosResponse>} Response.
 */
const fetcher = ({ login, year }, token) =>
  request(
    {
      query: QUERY,
      variables: {
        login,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      },
    },
    { Authorization: `bearer ${token}` },
  );

/**
 * @typedef {{
 *   createdAt: string,
 *   contributionsCollection: {
 *     contributionYears: number[],
 *     contributionCalendar: { weeks: import("../streak/stats.js").ContributionWeek[] },
 *   },
 * }} StreakUser
 */

/**
 * Fetch one year's contribution calendar.
 *
 * @param {string} login GitHub username.
 * @param {number} year Year.
 * @returns {Promise<StreakUser>} The user node.
 */
const fetchYear = async (login, year) => {
  const res = await retryer(fetcher, { login, year });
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
    const message = res?.data?.message || "Failed to retrieve contributions";
    throw new CustomError(message, CustomError.GRAPHQL_ERROR);
  }
  return user;
};

/**
 * Fetch every contribution calendar from the user's first year to now.
 *
 * @param {string} login GitHub username.
 * @param {{ startingYear?: number, now?: Date }} [options] Options.
 * @returns {Promise<import("../streak/stats.js").ContributionWeek[][]>} Weeks for each year.
 */
const fetchContributionCalendars = async (login, options = {}) => {
  const now = options.now || new Date();
  const currentYear = now.getUTCFullYear();
  const current = await fetchYear(login, currentYear);

  const createdYear = parseInt(current.createdAt.slice(0, 4), 10);
  const minimumYear = Math.max(
    options.startingYear || createdYear,
    GIT_FIRST_YEAR,
  );
  const years = [];
  for (let year = minimumYear; year < currentYear; year++) {
    years.push(year);
  }
  // A backdated commit (e.g. 1970) shows up as a contribution year before 2005.
  const contributionYears = current.contributionsCollection.contributionYears;
  const firstYear =
    contributionYears[contributionYears.length - 1] ?? createdYear;
  if (firstYear < GIT_FIRST_YEAR) {
    years.unshift(firstYear);
  }

  const previous = await Promise.all(
    years.map((year) => fetchYear(login, year)),
  );
  return [current, ...previous].map(
    (user) => user.contributionsCollection.contributionCalendar.weeks,
  );
};

export { fetchContributionCalendars };
