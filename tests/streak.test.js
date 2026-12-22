// @ts-check

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import streak from "../api/streak.js";
import {
  convertHexColors,
  formatPHPDate,
  getRequestedTheme,
  normalizeLocaleCode,
  removeAnimations,
  renderStreakCard,
  splitLines,
} from "../src/cards/streak.js";
import {
  getContributionDates,
  getContributionStats,
  getPreviousSunday,
  getWeeklyContributionStats,
  normalizeDays,
} from "../src/streak/stats.js";

/**
 * @param {Record<string, number>} counts Date -> count.
 * @returns {import("../src/streak/stats.js").ContributionWeek[]} One week holding every day.
 */
const weeksOf = (counts) => [
  {
    contributionDays: Object.entries(counts).map(
      ([date, contributionCount]) => ({
        date,
        contributionCount,
      }),
    ),
  },
];

describe("streak stats", () => {
  it("counts the current streak and keeps it alive through an empty today", () => {
    const stats = getContributionStats({
      "2024-03-01": 1,
      "2024-03-02": 0,
      "2024-03-03": 2,
      "2024-03-04": 3,
      "2024-03-05": 0, // today, nothing yet
    });
    expect(stats.totalContributions).toBe(6);
    expect(stats.firstContribution).toBe("2024-03-01");
    expect(stats.currentStreak).toEqual({
      start: "2024-03-03",
      end: "2024-03-04",
      length: 2,
    });
    expect(stats.longestStreak).toEqual({
      start: "2024-03-03",
      end: "2024-03-04",
      length: 2,
    });
  });

  it("resets the current streak to today after a missed day", () => {
    const stats = getContributionStats({
      "2024-03-01": 4,
      "2024-03-02": 5,
      "2024-03-03": 0,
      "2024-03-04": 0,
    });
    expect(stats.currentStreak).toEqual({
      start: "2024-03-04",
      end: "2024-03-04",
      length: 0,
    });
    expect(stats.longestStreak.length).toBe(2);
  });

  it("does not break a streak on excluded days", () => {
    // 2024-03-02 and 03 are Saturday and Sunday.
    const counts = {
      "2024-03-01": 1,
      "2024-03-02": 0,
      "2024-03-03": 0,
      "2024-03-04": 1,
    };
    expect(getContributionStats(counts).longestStreak.length).toBe(1);
    const stats = getContributionStats(
      counts,
      normalizeDays(["sat", "SUNDAY"]),
    );
    expect(stats.currentStreak).toEqual({
      start: "2024-03-01",
      end: "2024-03-04",
      length: 4,
    });
    expect(stats.excludedDays).toEqual(["Sat", "Sun"]);
  });

  it("normalizes day names and drops invalid ones", () => {
    expect(normalizeDays([" mon", "Tuesday", "xyz", ""])).toEqual([
      "Mon",
      "Tue",
    ]);
  });

  it("computes weekly streaks", () => {
    expect(getPreviousSunday("2024-03-06")).toBe("2024-03-03");
    expect(getPreviousSunday("2024-03-03")).toBe("2024-03-03");
    const stats = getWeeklyContributionStats({
      "2024-02-20": 1, // week of 02-18
      "2024-02-27": 0, // week of 02-25, empty
      "2024-03-04": 2, // week of 03-03
      "2024-03-11": 1, // week of 03-10
      "2024-03-17": 0, // week of 03-17 (this week, empty)
    });
    expect(stats.mode).toBe("weekly");
    expect(stats.totalContributions).toBe(4);
    expect(stats.currentStreak).toEqual({
      start: "2024-03-03",
      end: "2024-03-10",
      length: 2,
    });
  });

  it("throws on an empty calendar", () => {
    expect(() => getContributionStats({})).toThrow("No contributions found.");
  });

  it("flattens calendars in date order up to today, keeping a busy tomorrow", () => {
    const now = new Date("2024-03-05T12:00:00Z");
    const dates = getContributionDates(
      [
        weeksOf({ "2024-03-05": 1, "2024-03-06": 2, "2024-03-07": 3 }),
        weeksOf({ "2023-12-31": 1 }),
      ],
      now,
    );
    expect(Object.keys(dates)).toEqual([
      "2023-12-31",
      "2024-03-05",
      "2024-03-06",
    ]);
    const quiet = getContributionDates([weeksOf({ "2024-03-06": 0 })], now);
    expect(quiet).toEqual({});
  });
});

describe("streak card", () => {
  const stats = getContributionStats({
    "2024-01-01": 10,
    "2024-01-02": 0,
    "2024-01-03": 1200,
    "2024-01-04": 3,
  });
  const now = new Date("2024-06-01T00:00:00Z");

  it("renders numbers, labels and dates", () => {
    const svg = renderStreakCard(stats, {}, now);
    expect(svg).toContain("1,213");
    expect(svg).toContain("Total Contributions");
    expect(svg).toContain("Current Streak");
    expect(svg).toContain("Longest Streak");
    // Same year as `now`: no year in the dates.
    expect(svg).toContain("Jan 1 - Present");
    expect(svg).toContain("Jan 3 - Jan 4");
    expect(svg).toContain("width='495px' height='195px'");
  });

  it("shows the year for other years and supports short numbers", () => {
    const svg = renderStreakCard(
      stats,
      { short_numbers: "true" },
      new Date("2025-06-01T00:00:00Z"),
    );
    expect(svg).toContain("1.2K");
    expect(svg).toContain("Jan 1, 2024 - Present");
  });

  it("applies theme colours, validated overrides and hide_border", () => {
    const theme = getRequestedTheme({
      theme: "dark",
      ring: "e0fbfc",
      fire: "red",
      dates: "not-a-color'/><script>",
      hide_border: "true",
    });
    expect(theme.ring).toBe("#e0fbfc");
    expect(theme.fire).toBe("red");
    expect(theme.dates).toBe("#9E9E9E");
    expect(theme.border).toBe("#0000");
  });

  it("resolves the custom themes, with _ or - in the name", () => {
    expect(getRequestedTheme({ theme: "rushhiii" }).background).toBe("#1A1A1A");
    for (const name of ["navy_gold", "navy-gold"]) {
      const theme = getRequestedTheme({ theme: name });
      expect(theme.background).toBe("#1A1A2E");
      expect(theme.fire).toBe("#FFD700");
    }
  });

  it("builds a gradient background", () => {
    const theme = getRequestedTheme({ background: "45,ff0000,0000ff" });
    expect(theme.background).toBe("url(#gradient)");
    expect(theme.backgroundGradient).toContain("rotate(45)");
    expect(theme.backgroundGradient).toContain("stop-color='#0000ff'");
  });

  it("hides columns and widens the remaining ones", () => {
    const svg = renderStreakCard(
      stats,
      { hide_total_contributions: "true", hide_longest_streak: "true" },
      now,
    );
    // Hidden columns are drawn off-canvas, as in the original.
    expect(svg).toContain("translate(-999, 48)");
    expect(svg).toContain("translate(247.5, 48)");
    expect(svg).not.toMatch(/x1='247\.5'/);
  });

  it("translates labels and handles rtl", () => {
    const de = renderStreakCard(stats, { locale: "de" }, now);
    expect(de).toContain("Längste Serie");
    const he = renderStreakCard(stats, { locale: "he" }, now);
    expect(he).toContain("direction='rtl'");
  });

  it("formats dates with a PHP date_format", () => {
    const date = new Date("2024-03-09T00:00:00Z");
    expect(formatPHPDate(date, "j/n/Y")).toBe("9/3/2024");
    expect(formatPHPDate(date, "D, M jS")).toBe("Sat, Mar 9th");
    expect(formatPHPDate(date, "\\Y-m-d")).toBe("Y-03-09");
    const svg = renderStreakCard(stats, { date_format: "[Y.]n.j" }, now);
    expect(svg).toContain("1.3 - 1.4");
  });

  it("sanitizes border_radius", () => {
    const svg = renderStreakCard(stats, { border_radius: "4'/><x y='" }, now);
    expect(svg).toContain("rx='4'");
    expect(svg).not.toContain("<x y=");
  });

  it("normalizes locale codes", () => {
    expect(normalizeLocaleCode("ZH-hans")).toBe("zh_Hans");
    expect(normalizeLocaleCode("pt-br")).toBe("pt_BR");
    expect(normalizeLocaleCode("!!")).toBe("en");
  });

  it("splits long labels into two lines", () => {
    expect(splitLines("Longest Week Streak", 13, -9)).toBe(
      "<tspan x='0' dy='-9'>Longest Week</tspan><tspan x='0' dy='16'>Streak</tspan>",
    );
    expect(splitLines("A & B", 0, 0)).toBe("A &amp; B");
  });

  it("converts 4/8-digit hex colours and strips animations", () => {
    expect(convertHexColors("<rect fill='#ff000080'/>")).toBe(
      "<rect fill='#ff0000' fill-opacity='0.5019607843137255'/>",
    );
    const svg = removeAnimations(renderStreakCard(stats, {}, now));
    expect(svg).not.toContain("<style>");
    expect(svg).not.toContain("animation:");
  });
});

describe("streak api", () => {
  const mock = new MockAdapter(axios);
  afterEach(() => mock.reset());

  const year = new Date().getUTCFullYear();
  const user = (
    /** @type {number} */ y,
    /** @type {Record<string, number>} */ counts,
  ) => ({
    data: {
      user: {
        createdAt: `${year - 1}-05-01T00:00:00Z`,
        contributionsCollection: {
          contributionYears: [year, year - 1],
          contributionCalendar: { weeks: weeksOf(counts) },
        },
      },
    },
  });

  const res = () => ({
    setHeader: jest.fn(),
    send: jest.fn((/** @type {string} */ body) => body),
    status: jest.fn(function () {
      // @ts-ignore
      return this;
    }),
  });

  it("fetches every year and renders the card", async () => {
    const years = [];
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      const { variables } = JSON.parse(config.data);
      const y = parseInt(variables.from.slice(0, 4), 10);
      years.push(y);
      return [
        200,
        y === year
          ? user(y, { [`${year}-01-01`]: 2 })
          : user(y, { [`${y}-06-01`]: 5 }),
      ];
    });
    const response = res();
    await streak({ query: { user: "rushhiii", theme: "dark" } }, response);
    expect(years.sort()).toEqual([year - 1, year]);
    const svg = response.send.mock.calls[0][0];
    expect(svg).toContain("Total Contributions");
    expect(svg).toMatch(/>\s*7\s*</);
    expect(response.setHeader).toHaveBeenCalledWith(
      "Content-Type",
      "image/svg+xml",
    );
    expect(response.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      expect.stringContaining("max-age=10800"),
    );
  });

  it("returns JSON stats with type=json", async () => {
    mock
      .onPost("https://api.github.com/graphql")
      .reply(200, user(year, { [`${year}-01-01`]: 3 }));
    const response = res();
    await streak({ query: { username: "rushhiii", type: "json" } }, response);
    const body = JSON.parse(response.send.mock.calls[0][0]);
    expect(body.mode).toBe("daily");
    expect(body.totalContributions).toBeGreaterThanOrEqual(3);
  });

  it("renders an error card for an unknown user", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      data: { user: null },
      errors: [{ type: "NOT_FOUND", message: "Could not resolve to a User" }],
    });
    const response = res();
    await streak({ query: { user: "nobody-here" } }, response);
    expect(response.send.mock.calls[0][0]).toContain(
      "Could not resolve to a User",
    );
  });

  it("asks for a user when none is given", async () => {
    const response = res();
    await streak({ query: {} }, response);
    expect(response.send.mock.calls[0][0]).toContain(
      "Missing ?user= parameter",
    );
  });
});
