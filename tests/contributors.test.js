// @ts-check

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import contributors from "../api/contributors.js";
import {
  calculateContributionRank,
  calculateRank,
  renderContributorsCard,
  sortRows,
  toRows,
} from "../src/cards/contributors.js";
import { excludeRepositories } from "../src/common/envs.js";
import { splitTimeRange } from "../src/fetchers/contributors.js";

/**
 * @param {string} name Repo name.
 * @param {number} stars Stars.
 * @param {number=} mine The user's commits.
 * @returns {any} Repo node.
 */
const repo = (name, stars, mine) => ({
  owner: {
    avatarUrl: `https://avatars.githubusercontent.com/u/${name.length}?v=4`,
  },
  url: `https://github.com/org/${name}`,
  name,
  nameWithOwner: `org/${name}`,
  stargazerCount: stars,
  ...(mine === undefined ? {} : { numOfMyContributions: mine }),
});

describe("contributors ranks and rows", () => {
  it("ranks repositories by stars", () => {
    expect(calculateRank(0)).toBe("B");
    expect(calculateRank(50)).toBe("B+");
    expect(calculateRank(100)).toBe("A");
    expect(calculateRank(500)).toBe("A+");
    expect(calculateRank(1000)).toBe("S");
    expect(calculateRank(10000)).toBe("S+");
  });

  it("ranks the user among human contributors", () => {
    const people = [
      { contributions: 100, type: "User" },
      { contributions: 50, type: "User" },
      { contributions: 10, type: "User" },
      { contributions: 999, type: "Bot" },
    ];
    expect(calculateContributionRank(people, 100)).toBe("S+");
    expect(calculateContributionRank(people, 10)).toBe("B");
    expect(calculateContributionRank([], 10)).toBe("B");
  });

  it("hides ranks, sorts by stars and limits", () => {
    const rows = toRows([repo("a", 5), repo("b", 700), repo("c", 60)], {
      hide: ["B"],
    });
    expect(rows.map((r) => r.name)).toEqual(["b", "c"]);
    const sorted = sortRows(
      toRows([repo("a", 5), repo("b", 700), repo("c", 60)]),
      {
        limit: 2,
      },
    );
    expect(sorted.map((r) => r.name)).toEqual(["b", "c"]);
  });

  it("sorts by the user's commits when there are no contribution ranks", () => {
    const rows = toRows([
      repo("a", 5, 40),
      repo("b", 700, 1),
      repo("c", 60, 40),
    ]);
    expect(
      sortRows(rows, { order_by: "contributions" }).map((r) => r.name),
    ).toEqual(["c", "a", "b"]);
  });

  it("renders rows with the title and rank circles", () => {
    const svg = renderContributorsCard(
      "Rushi",
      sortRows(toRows([repo("enso", 120), repo("tiny", 2)])),
      { theme: "dark", hide_border: true },
    );
    expect(svg).toContain("Rushi's GitHub Contributor Stats");
    expect(svg).toContain(">enso<");
    expect(svg.match(/data-testid="rank-circle"/g)).toHaveLength(2);
    expect(svg).toContain('stroke-opacity="0"');
  });

  it("splits long ranges into halves and short ones into months", () => {
    const year = splitTimeRange({
      from: "2024-01-01T00:00:00Z",
      to: "2024-12-31T23:59:59Z",
    });
    expect(year).toEqual([
      // 11 months apart: split after floor(11 / 2) = 5 months, as the original does.
      { from: "2024-01-01T00:00:00Z", to: "2024-05-31T23:59:59.999Z" },
      { from: "2024-06-01T00:00:00.000Z", to: "2024-12-31T23:59:59Z" },
    ]);
    const quarter = splitTimeRange({
      from: "2024-01-01T00:00:00.000Z",
      to: "2024-03-31T23:59:59Z",
    });
    expect(quarter).toHaveLength(3);
    expect(quarter[1]).toEqual({
      from: "2024-02-01T00:00:00.000Z",
      to: "2024-02-29T23:59:59.999Z",
    });
    const month = { from: "2024-01-01T00:00:00Z", to: "2024-01-31T23:59:59Z" };
    expect(splitTimeRange(month)).toEqual([month]);
  });
});

describe("contributors api", () => {
  const mock = new MockAdapter(axios);
  afterEach(() => mock.reset());

  const res = () => ({
    setHeader: jest.fn(),
    send: jest.fn((/** @type {string} */ body) => body),
  });

  it("renders recent contributions, limited, with avatars only for shown rows", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      data: {
        user: {
          name: "Rushi Patel",
          repositoriesContributedTo: {
            nodes: [repo("alpha", 10), repo("beta", 2000), repo("gamma", 300)],
          },
        },
      },
    });
    const avatarCalls = [];
    mock.onGet(/avatars\.githubusercontent\.com/).reply((config) => {
      avatarCalls.push(config.url);
      return [200, Buffer.from("png"), { "content-type": "image/png" }];
    });

    const response = res();
    await contributors(
      { query: { username: "rushhiii", limit: "2" } },
      response,
    );
    const svg = response.send.mock.calls[0][0];
    expect(svg).toContain("Rushi Patel's GitHub Contributor Stats");
    expect(svg).toContain(">beta<");
    expect(svg).toContain(">gamma<");
    expect(svg).not.toContain(">alpha<");
    expect(svg).toContain("data:image/png;base64,");
    expect(avatarCalls).toHaveLength(2);
    expect(avatarCalls[0]).toContain("s=50");
  });

  it("sums commits per repository across years", async () => {
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      const { query, variables } = JSON.parse(config.data);
      if (query.includes("contributionYears")) {
        return [
          200,
          {
            data: {
              user: {
                name: null,
                contributionsCollection: { contributionYears: [2025, 2024] },
              },
            },
          },
        ];
      }
      const y = variables.from.slice(0, 4);
      const byRepo =
        y === "2025"
          ? [
              {
                contributions: { totalCount: 3 },
                repository: repo("shared", 9),
              },
            ]
          : [
              {
                contributions: { totalCount: 4 },
                repository: repo("shared", 9),
              },
              { contributions: { totalCount: 1 }, repository: repo("old", 1) },
            ];
      return [
        200,
        {
          data: {
            user: {
              contributionsCollection: {
                commitContributionsByRepository: byRepo,
              },
            },
          },
        },
      ];
    });
    mock
      .onGet(/avatars/)
      .reply(200, Buffer.from("x"), { "content-type": "image/png" });

    const response = res();
    await contributors(
      {
        query: {
          username: "rushhiii",
          combine_all_yearly_contributions: "true",
          order_by: "contributions",
        },
      },
      response,
    );
    const svg = response.send.mock.calls[0][0];
    // name falls back to the login, rows ordered by commits (7 vs 1)
    expect(svg).toContain("rushhiii's GitHub Contributor Stats");
    expect(svg.indexOf(">shared<")).toBeLessThan(svg.indexOf(">old<"));
    expect(svg).toContain("org/shared (B)");
  });

  it.each([
    ["recent", {}],
    ["all-years", { combine_all_yearly_contributions: "true" }],
  ])(
    "leaves private repositories out of the %s list",
    async (_, extraParams) => {
      const nodes = [
        { ...repo("open", 1), isPrivate: false },
        { ...repo("secret", 9), isPrivate: true },
      ];
      const queries = [];
      mock.onPost("https://api.github.com/graphql").reply((config) => {
        queries.push(JSON.parse(config.data).query);
        return [
          200,
          {
            data: {
              user: {
                name: "Octo",
                repositoriesContributedTo: { nodes },
                contributionsCollection: {
                  contributionYears: [2025],
                  commitContributionsByRepository: nodes.map((repository) => ({
                    contributions: { totalCount: 2 },
                    repository,
                  })),
                },
              },
            },
          },
        ];
      });
      mock
        .onGet(/avatars/)
        .reply(200, Buffer.from("x"), { "content-type": "image/png" });

      const response = res();
      await contributors(
        { query: { username: "octocat", ...extraParams } },
        response,
      );
      const svg = response.send.mock.calls[0][0];
      expect(svg).toContain(">open<");
      expect(svg).not.toContain("secret");
      expect(queries.at(-1)).toContain("isPrivate");
    },
  );

  it("leaves out repositories named in EXCLUDE_REPO", async () => {
    excludeRepositories.push("skipped");
    try {
      mock.onPost("https://api.github.com/graphql").reply(200, {
        data: {
          user: {
            name: "Octo",
            repositoriesContributedTo: {
              nodes: [repo("kept", 1), repo("skipped", 9)],
            },
          },
        },
      });
      mock
        .onGet(/avatars/)
        .reply(200, Buffer.from("x"), { "content-type": "image/png" });
      const response = res();
      await contributors({ query: { username: "octocat" } }, response);
      const svg = response.send.mock.calls[0][0];
      expect(svg).toContain(">kept<");
      expect(svg).not.toContain("skipped");
    } finally {
      excludeRepositories.pop();
    }
  });

  it("shows an error card when the user does not exist", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      data: { user: null },
      errors: [{ type: "NOT_FOUND", message: "Could not resolve to a User" }],
    });
    const response = res();
    await contributors({ query: { username: "nobody-here" } }, response);
    expect(response.send.mock.calls[0][0]).toContain(
      "Could not resolve to a User",
    );
  });

  it("asks for a username", async () => {
    const response = res();
    await contributors({ query: {} }, response);
    expect(response.send.mock.calls[0][0]).toContain("Missing username");
  });
});
