// @ts-check

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import badge from "../api/badge.js";
import { parseColor, renderBadge, textColorFor } from "../src/badges/render.js";
import { verdanaWidth } from "../src/badges/verdana.js";

const GRAPHQL = "https://api.github.com/graphql";
const REDIS = "https://redis.example.upstash.io";

const res = () => {
  /** @type {any} */
  const r = {
    headers: /** @type {Record<string, string>} */ ({}),
    statusCode: 200,
    setHeader: jest.fn((/** @type {string} */ k, /** @type {string} */ v) => {
      r.headers[k] = v;
    }),
    send: jest.fn((/** @type {string} */ body) => body),
  };
  r.status = jest.fn((/** @type {number} */ code) => {
    r.statusCode = code;
    return r;
  });
  return r;
};

/**
 * @param {any} r Response.
 * @returns {string} SVG sent.
 */
const sent = (r) => r.send.mock.calls[0][0];

describe("badge rendering", () => {
  it("sizes text like shields.io", () => {
    // shields draws STARS 39.25px wide and 96 (bold) 16.5px wide.
    expect(Math.abs(verdanaWidth("STARS", 10) + 1.25 * 5 - 39.25)).toBeLessThan(
      1,
    );
    expect(
      Math.abs(verdanaWidth("96", 10, true) + 1.25 * 2 - 16.5),
    ).toBeLessThan(1);
  });

  it("draws label, message and logo, uppercased and escaped", () => {
    const svg = renderBadge({
      label: "Stars <b>",
      message: "96",
      labelColor: "#e0fbfc",
      color: "#000000",
      logo: "star",
    });
    expect(svg).toContain('height="28"');
    expect(svg).toContain("STARS &#60;B&#62;: 96");
    expect(svg).toContain('fill="#e0fbfc"');
    // Light label: dark text and a dark icon by default.
    expect(svg).toContain('fill="#333"');
    expect(svg).toContain('viewBox="0 0 16 16" fill="#333"');
  });

  it("draws the four default icons as one set, and escapes quotes", () => {
    for (const logo of ["eye", "star", "fork", "people"]) {
      const svg = renderBadge({ label: '"x', message: "1", logo });
      expect(svg).toContain('stroke="currentColor" stroke-width="1.5"');
      expect(svg).toContain('aria-label="&#34;X: 1"');
    }
  });

  it("parses colours and picks readable text", () => {
    expect(parseColor("E0FBFC", "#555")).toBe("#e0fbfc");
    expect(parseColor("gray", "#000")).toBe("#555555");
    expect(parseColor("teal", "#000")).toBe("teal");
    expect(parseColor("'/><script>", "#000")).toBe("#000");
    expect(textColorFor("#000000")).toBe("#fff");
    expect(textColorFor("#fff")).toBe("#333");
  });
});

describe("badge api", () => {
  const mock = new MockAdapter(axios);
  const env = { ...process.env };
  beforeEach(() => {
    process.env.KV_REST_API_URL = REDIS;
    process.env.KV_REST_API_TOKEN = "token";
  });
  afterEach(() => {
    mock.reset();
    process.env = { ...env };
  });

  const user = (nodes, hasNextPage = false) => ({
    data: {
      user: {
        followers: { totalCount: 25 },
        repositories: {
          nodes,
          pageInfo: { hasNextPage, endCursor: "next" },
        },
      },
    },
  });

  it("sums stars and forks across pages", async () => {
    mock
      .onPost(GRAPHQL)
      .replyOnce(200, user([{ stargazerCount: 90, forkCount: 10 }], true))
      .onPost(GRAPHQL)
      .replyOnce(200, user([{ stargazerCount: 6, forkCount: 9 }]));

    const stars = res();
    await badge({ query: { username: "rushhiii", type: "stars" } }, stars);
    expect(sent(stars)).toContain("STARS: 96");
    expect(stars.headers["Cache-Control"]).toContain("max-age=14400");
  });

  it("shows followers", async () => {
    mock.onPost(GRAPHQL).reply(200, user([]));
    const r = res();
    await badge({ query: { username: "rushhiii", type: "followers" } }, r);
    expect(sent(r)).toContain("FOLLOWERS: 25");
  });

  it("counts a view without caching, importing komarev's total first", async () => {
    const commands = [];
    mock.onPost(REDIS).reply((config) => {
      const command = JSON.parse(config.data);
      commands.push(command);
      const result = { INCR: 1, SET: "OK", INCRBY: 4645 }[command[0]];
      return [200, { result }];
    });
    mock
      .onGet(/komarev\.com/)
      .reply(200, '<svg aria-label="PROFILE VIEWS: 4,644"></svg>');

    const r = res();
    await badge(
      { query: { username: "rushhiii", type: "views", abbreviated: "true" } },
      r,
    );
    expect(commands).toEqual([
      ["INCR", "views:rushhiii"],
      ["SET", "views-imported:rushhiii", "1", "NX"],
      ["INCRBY", "views:rushhiii", 4644],
    ]);
    expect(mock.history.get[0].params.style).toBe("for-the-badge");
    expect(sent(r)).toContain("PROFILE VIEWS: 4.6K");
    expect(r.headers["Cache-Control"]).toContain("no-store");
  });

  it("imports from komarev's plain style too, and repairs a low count", async () => {
    const commands = [];
    mock.onPost(REDIS).reply((config) => {
      const command = JSON.parse(config.data);
      commands.push(command);
      const result = { INCR: 2, SET: "OK", INCRBY: 4648 }[command[0]];
      return [200, { result }];
    });
    mock
      .onGet(/komarev\.com/)
      .reply(200, "<svg><text>Profile views</text><text>4,646</text></svg>");
    const r = res();
    await badge({ query: { username: "rushhiii", type: "views" } }, r);
    expect(commands[2]).toEqual(["INCRBY", "views:rushhiii", 4646]);
    expect(sent(r)).toContain("PROFILE VIEWS: 4,648");
  });

  it("skips the import when it already ran", async () => {
    mock.onPost(REDIS).reply((config) => {
      const command = JSON.parse(config.data);
      return [200, { result: command[0] === "INCR" ? 3 : null }];
    });
    const r = res();
    await badge({ query: { username: "rushhiii", type: "views" } }, r);
    expect(sent(r)).toContain("PROFILE VIEWS: 3");
    expect(mock.history.get).toHaveLength(0);
  });

  it("only imports once", async () => {
    mock.onPost(REDIS).reply(200, { result: 4700 });
    const r = res();
    await badge({ query: { username: "rushhiii", type: "views" } }, r);
    expect(sent(r)).toContain("PROFILE VIEWS: 4,700");
    expect(mock.history.get).toHaveLength(0);
  });

  it("shows views without counting when count=false", async () => {
    const commands = [];
    mock.onPost(REDIS).reply((config) => {
      commands.push(JSON.parse(config.data));
      return [200, { result: "4700" }];
    });
    const r = res();
    await badge(
      { query: { username: "rushhiii", type: "views", count: "false" } },
      r,
    );
    expect(commands).toEqual([["GET", "views:rushhiii"]]);
    expect(sent(r)).toContain("PROFILE VIEWS: 4,700");
  });

  it("says when views have no database", async () => {
    delete process.env.KV_REST_API_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    const r = res();
    await badge({ query: { username: "rushhiii", type: "views" } }, r);
    expect(r.statusCode).toBe(503);
    expect(sent(r)).toContain("NO DATABASE");
  });

  it("rejects a missing username or unknown type", async () => {
    const a = res();
    await badge({ query: { type: "stars" } }, a);
    expect(a.statusCode).toBe(400);
    const b = res();
    await badge({ query: { username: "rushhiii", type: "likes" } }, b);
    expect(sent(b)).toContain("UNKNOWN TYPE");
  });

  it("reports a missing user", async () => {
    mock.onPost(GRAPHQL).reply(200, {
      errors: [{ type: "NOT_FOUND", message: "Could not resolve to a User" }],
    });
    const r = res();
    await badge({ query: { username: "nobody-here", type: "stars" } }, r);
    expect(r.statusCode).toBe(404);
    expect(sent(r)).toContain("USER NOT FOUND");
  });
});
