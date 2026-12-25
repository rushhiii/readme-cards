// @ts-check

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import terminal from "../api/terminal.js";
import { renderTerminalCard, terminalTarget } from "../src/cards/terminal.js";

const GRAPHQL = "https://api.github.com/graphql";
const mock = new MockAdapter(axios);
afterEach(() => mock.reset());

const repo = (name, extra = {}) => ({
  name,
  isPrivate: false,
  owner: { login: "rushhiii" },
  ...extra,
});

const data = {
  name: "Rushi",
  bio: "Student",
  site: "https://example.com/",
  repos: [{ name: "viora" }, { name: "bashfolio" }, { name: "docs" }],
};

/**
 * @param {Record<string, string>} query Query.
 * @returns {Promise<{ svg: string, headers: Record<string, string> }>} Reply.
 */
const get = async (query) => {
  /** @type {Record<string, string>} */
  const headers = {};
  const send = jest.fn();
  await terminal(
    { query },
    {
      setHeader: (/** @type {string} */ k, /** @type {string} */ v) => {
        headers[k] = v;
      },
      send,
    },
  );
  return { svg: String(send.mock.calls[0][0]), headers };
};

/**
 * @param {string} name Printed name.
 * @param {string} svg Card.
 * @returns {[number, number]} A point on that name.
 */
const pointOn = (name, svg) => {
  const at = new RegExp(`x="([\\d.]+)" y="(\\d+)"[^>]*>${name}<`).exec(svg);
  return [Number(at?.[1]) + 5, Number(at?.[2]) - 4];
};

describe("terminal card", () => {
  it("finds the project or site under a click", () => {
    const svg = renderTerminalCard(data, { username: "rushhiii" });
    for (const { name } of data.repos) {
      expect(terminalTarget(data, [], ...pointOn(name, svg))).toEqual({
        repo: name,
      });
    }
    expect(terminalTarget(data, [], ...pointOn("example.com", svg))).toEqual({
      site: true,
    });
    expect(terminalTarget(data, [], ...pointOn("Student", svg))).toEqual({});
    // Beside "docs", where the second column is empty.
    const [, y] = pointOn("docs", svg);
    expect(terminalTarget(data, [], 250, y)).toEqual({});
    expect(terminalTarget(data, [], NaN, NaN)).toEqual({});
  });

  it("uses one column when names are too long for two", () => {
    const long = {
      ...data,
      repos: [
        { name: "Scriptable-iOSWidgets" },
        { name: "github-readme-streak-stats" },
      ],
    };
    const svg = renderTerminalCard(long, { username: "rushhiii" });
    expect(pointOn("github-readme-streak-stats", svg)[0]).toBe(
      pointOn("Scriptable-iOSWidgets", svg)[0],
    );
  });

  it("draws without repositories or a site", () => {
    const svg = renderTerminalCard(
      { ...data, repos: [], site: "" },
      { username: "rushhiii" },
    );
    expect(svg).toContain("whoami");
    expect(svg).not.toContain("live.txt");
  });

  it("stops moving when asked", () => {
    const options = { username: "rushhiii" };
    expect(renderTerminalCard(data, options)).toContain(
      "prefers-reduced-motion:no-preference",
    );
    expect(
      renderTerminalCard(data, { ...options, disable_animations: true }),
    ).not.toContain("@keyframes");
  });

  it("escapes text from the query", async () => {
    mock.onPost(GRAPHQL).reply(200, {
      data: { user: { name: "R", bio: "", websiteUrl: "" } },
    });
    const { svg } = await get({
      username: "rushhiii",
      repos: 'viora:"><script>',
      bio: '"><script>',
      site: '"><script>',
      bg_color: '"><script>',
    });
    expect(svg).toContain("whoami");
    expect(svg).not.toContain("<script>");
    expect(svg).not.toContain('"">');
  });

  it("sends a click on, but only to the profile's own site", async () => {
    mock.onPost(GRAPHQL).reply(200, {
      data: { user: { name: "R", bio: "", websiteUrl: "https://mine.dev" } },
    });
    const open = async (/** @type {number[]} */ point) => {
      const redirect = jest.fn();
      await terminal(
        {
          query: {
            username: "rushhiii",
            repos: "Long-Name:short,viora",
            site: "evil.example",
            open: point.length ? `?${point}` : "",
          },
        },
        { setHeader: jest.fn(), redirect, send: jest.fn() },
      );
      return redirect.mock.calls[0][1];
    };
    expect(await open([30, 97])).toBe("https://github.com/rushhiii/Long-Name");
    expect(await open([90, 97])).toBe("https://github.com/rushhiii/viora");
    expect(await open([30, 140])).toBe("https://mine.dev");
    expect(await open([])).toBe("https://github.com/rushhiii");
  });

  it("lists the user's own public pins by default, and caches", async () => {
    mock.onPost(GRAPHQL).reply(200, {
      data: {
        user: {
          name: "R",
          bio: "",
          websiteUrl: "",
          pinnedItems: {
            nodes: [
              repo("viora"),
              repo("hidden", { isPrivate: true }),
              repo("theirs", { owner: { login: "someone" } }),
            ],
          },
          repositories: { nodes: [repo("other")] },
        },
      },
    });
    const { svg, headers } = await get({ username: "rushhiii" });
    expect(svg).toContain(">viora<");
    expect(svg).not.toMatch(/hidden<|theirs<|other</);
    expect(headers["Cache-Control"]).toContain("max-age=86400");
  });

  it("explains a missing username, or unknown username", async () => {
    expect((await get({})).svg).toContain("username");
    mock.onPost(GRAPHQL).replyOnce(200, {
      data: { user: null },
      errors: [{ type: "NOT_FOUND", message: "Could not resolve to a User" }],
    });
    expect((await get({ username: "nobody" })).svg).toContain(
      "Could not resolve",
    );
  });
});
