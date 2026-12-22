// @ts-check
// Streak calculations, ported from DenverCoder1/github-readme-streak-stats
// api/stats.php (MIT). Dates are "YYYY-MM-DD" strings in UTC, which is what
// the PHP original does on Vercel, so string comparison orders them.

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * @param {Date} date Date.
 * @returns {string} The UTC date as YYYY-MM-DD.
 */
const toISODate = (date) => date.toISOString().slice(0, 10);

/**
 * @param {string} date YYYY-MM-DD.
 * @returns {Date} Midnight UTC of that date.
 */
const parseISODate = (date) => new Date(`${date}T00:00:00Z`);

/**
 * @param {string} date YYYY-MM-DD.
 * @param {number} days Days to add, may be negative.
 * @returns {string} The shifted date.
 */
const addDays = (date, days) => {
  const d = parseISODate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
};

/**
 * @typedef {{ contributionDays: { contributionCount: number, date: string }[] }} ContributionWeek
 * @typedef {Record<string, number>} ContributionDates
 */

/**
 * Flatten yearly contribution calendars into date -> count, up to today.
 * Tomorrow is kept when it already has contributions (time zones ahead of UTC).
 *
 * @param {ContributionWeek[][]} calendars Weeks of each year's calendar, in any order.
 * @param {Date=} now Current time (for tests).
 * @returns {ContributionDates} Dates in ascending order mapped to counts.
 */
const getContributionDates = (calendars, now = new Date()) => {
  const today = toISODate(now);
  const tomorrow = addDays(today, 1);
  /** @type {[string, number][]} */
  const entries = [];
  for (const weeks of calendars) {
    for (const week of weeks) {
      for (const { date, contributionCount: count } of week.contributionDays) {
        if (date <= today || (date === tomorrow && count > 0)) {
          entries.push([date, count]);
        }
      }
    }
  }
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries);
};

/**
 * Normalize day names, e.g. ["Sunday", " mon", "TUE", "x"] -> ["Sun", "Mon", "Tue"].
 *
 * @param {string[]} days Day names.
 * @returns {string[]} Valid three-letter day names.
 */
const normalizeDays = (days) =>
  days
    .map((day) => {
      const trimmed = day.trim().toLowerCase();
      return (trimmed.charAt(0).toUpperCase() + trimmed.slice(1)).slice(0, 3);
    })
    .filter((day) => DAY_NAMES.includes(day));

/**
 * @param {string} date YYYY-MM-DD.
 * @param {string[]} excludedDays Three-letter day names.
 * @returns {boolean} Whether the date falls on an excluded day.
 */
const isExcludedDay = (date, excludedDays) =>
  excludedDays.length > 0 &&
  excludedDays.includes(DAY_NAMES[parseISODate(date).getUTCDay()]);

/**
 * @typedef {{ start: string, end: string, length: number }} Streak
 * @typedef {{
 *   mode: "daily" | "weekly",
 *   totalContributions: number,
 *   firstContribution: string,
 *   longestStreak: Streak,
 *   currentStreak: Streak,
 *   excludedDays: string[],
 * }} StreakStats
 */

/**
 * @param {string} first First date.
 * @param {"daily" | "weekly"} mode Mode.
 * @param {string[]} excludedDays Excluded days.
 * @returns {StreakStats} Empty stats.
 */
const emptyStats = (first, mode, excludedDays) => ({
  mode,
  totalContributions: 0,
  firstContribution: "",
  longestStreak: { start: first, end: first, length: 0 },
  currentStreak: { start: first, end: first, length: 0 },
  excludedDays,
});

/**
 * Walk ordered periods and track the current and longest streak.
 *
 * @param {StreakStats} stats Stats to fill in.
 * @param {[string, number][]} periods Ordered [period, count] pairs.
 * @param {string} last The final period: a gap here does not break the streak.
 * @param {(period: string) => boolean} keepsStreak Whether an empty period keeps an ongoing streak.
 * @returns {StreakStats} The filled stats.
 */
const walkStreaks = (stats, periods, last, keepsStreak) => {
  const current = stats.currentStreak;
  const longest = stats.longestStreak;
  for (const [period, count] of periods) {
    stats.totalContributions += count;
    if (count > 0 || (current.length > 0 && keepsStreak(period))) {
      current.length += 1;
      current.end = period;
      if (current.length === 1) {
        current.start = period;
      }
      if (current.length > longest.length) {
        longest.start = current.start;
        longest.end = current.end;
        longest.length = current.length;
      }
    } else if (period !== last) {
      current.length = 0;
      current.start = last;
      current.end = last;
    }
  }
  return stats;
};

/**
 * Daily streak stats.
 *
 * @param {ContributionDates} contributions Ordered dates mapped to counts.
 * @param {string[]=} excludedDays Days of the week that never break a streak.
 * @returns {StreakStats} Stats.
 */
const getContributionStats = (contributions, excludedDays = []) => {
  const dates = Object.keys(contributions);
  if (dates.length === 0) {
    throw new Error("No contributions found.");
  }
  const stats = emptyStats(dates[0], "daily", excludedDays);
  stats.firstContribution = dates.find((date) => contributions[date] > 0) || "";
  return walkStreaks(
    stats,
    Object.entries(contributions),
    dates[dates.length - 1],
    (date) => isExcludedDay(date, excludedDays),
  );
};

/**
 * @param {string} date YYYY-MM-DD.
 * @returns {string} The Sunday on or before the date.
 */
const getPreviousSunday = (date) =>
  addDays(date, -parseISODate(date).getUTCDay());

/**
 * Weekly streak stats: a week counts if it has any contribution.
 *
 * @param {ContributionDates} contributions Ordered dates mapped to counts.
 * @returns {StreakStats} Stats.
 */
const getWeeklyContributionStats = (contributions) => {
  const dates = Object.keys(contributions);
  if (dates.length === 0) {
    throw new Error("No contributions found.");
  }
  const stats = emptyStats(getPreviousSunday(dates[0]), "weekly", []);
  stats.firstContribution = dates.find((date) => contributions[date] > 0) || "";
  /** @type {Map<string, number>} */
  const weeks = new Map();
  for (const [date, count] of Object.entries(contributions)) {
    const week = getPreviousSunday(date);
    weeks.set(week, (weeks.get(week) || 0) + Math.max(count, 0));
  }
  return walkStreaks(
    stats,
    [...weeks.entries()],
    getPreviousSunday(dates[dates.length - 1]),
    () => false,
  );
};

export {
  DAY_NAMES,
  toISODate,
  getContributionDates,
  normalizeDays,
  isExcludedDay,
  getContributionStats,
  getPreviousSunday,
  getWeeklyContributionStats,
};
