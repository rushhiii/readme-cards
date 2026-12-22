// @ts-check

import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import pin from "../api/pin.js";
import { guardAccess } from "../src/common/access.js";
import { resetReserveCache } from "../src/common/reserve.js";

const RATE_LIMIT = "https://api.github.com/rate_limit";
const mock = new MockAdapter(axios);
const env = { ...process.env };

const res = () => ({
  setHeader: jest.fn(),
  send: jest.fn((/** @type {string} */ body) => body),
});

/**
 * @param {Record<string, number>} remaining Points left, by resource.
 * @returns {any} GitHub's /rate_limit body.
 */
const limits = ({ graphql = 5000, core = 5000, search = 30 }) => ({
  resources: {
    graphql: { limit: 5000, remaining: graphql },
    core: { limit: 5000, remaining: core },
    search: { limit: 30, remaining: search },
  },
});

/**
 * @param {string} id Username or gist ID.
 * @param {"username" | "gist" | "wakatime"} [type] Identifier type.
 * @returns {Promise<boolean>} Whether the request may go on.
 */
const passes = async (id, type = "username") =>
  (await guardAccess({ res: res(), id, type, colors: {} })).isPassed;

beforeEach(() => {
  process.env.OWNER = "octocat, hubot";
  process.env.PAT_1 = "one";
  delete process.env.PAT_2;
  delete process.env.VERCEL_GIT_REPO_OWNER;
  resetReserveCache();
});
afterEach(() => mock.reset());
afterAll(() => {
  process.env = env;
});

describe("the owner's share of the rate limit", () => {
  it("lets guests in while more than half is left", async () => {
    mock.onGet(RATE_LIMIT).reply(200, limits({ graphql: 2501 }));
    expect(await passes("guest")).toBe(true);
  });

  it.each(["graphql", "core", "search"])(
    "stops guests when %s is down to half",
    async (resource) => {
      const half = resource === "search" ? 15 : 2500;
      mock.onGet(RATE_LIMIT).reply(200, limits({ [resource]: half }));
      expect(await passes("guest")).toBe(false);
      expect(await passes("abc123", "gist")).toBe(false);
    },
  );

  it("never checks or stops the owners, whatever the case", async () => {
    mock.onGet(RATE_LIMIT).reply(200, limits({ graphql: 0 }));
    expect(await passes("OctoCat")).toBe(true);
    expect(await passes("hubot")).toBe(true);
    expect(mock.history.get).toHaveLength(0);
  });

  it("leaves WakaTime alone, which has no GitHub calls", async () => {
    mock.onGet(RATE_LIMIT).reply(200, limits({ graphql: 0 }));
    expect(await passes("guest", "wakatime")).toBe(true);
  });

  it("falls back to the repository owner on Vercel", async () => {
    delete process.env.OWNER;
    process.env.VERCEL_GIT_REPO_OWNER = "octocat";
    mock.onGet(RATE_LIMIT).reply(200, limits({ graphql: 0 }));
    expect(await passes("octocat")).toBe(true);
    expect(await passes("guest")).toBe(false);
  });

  it("does nothing without an owner", async () => {
    delete process.env.OWNER;
    expect(await passes("guest")).toBe(true);
    expect(mock.history.get).toHaveLength(0);
  });

  it("lets guests in when another token has room", async () => {
    process.env.PAT_2 = "two";
    mock.onGet(RATE_LIMIT).reply((config) => [
      200,
      limits({
        graphql: config.headers?.Authorization === "bearer two" ? 4000 : 0,
      }),
    ]);
    expect(await passes("guest")).toBe(true);
  });

  it("asks GitHub once for a burst of guests", async () => {
    mock.onGet(RATE_LIMIT).reply(200, limits({}));
    await Promise.all(["a", "b", "c"].map((id) => passes(id)));
    expect(mock.history.get).toHaveLength(1);
  });

  it("lets requests on when the limit can't be read", async () => {
    mock.onGet(RATE_LIMIT).networkError();
    expect(await passes("guest")).toBe(true);
  });

  it("sends a guest a card that says so, without fetching data", async () => {
    mock.onGet(RATE_LIMIT).reply(200, limits({ graphql: 10 }));
    const response = res();
    await pin({ query: { username: "guest", repo: "x" } }, response);
    expect(response.send.mock.calls[0][0]).toContain("busy");
    expect(mock.history.post).toHaveLength(0);
    expect(response.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      expect.stringContaining("s-maxage=600"),
    );
  });
});
