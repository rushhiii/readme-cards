// @ts-check

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import quote from "../api/quote.js";
import { renderQuoteCard, wrapLines } from "../src/cards/quote.js";
import { clearQuoteCache, fetchQuote } from "../src/fetchers/quote.js";

const SOURCE = /programming-quotes-api/;

const res = () => {
  /** @type {any} */
  const r = {
    headers: /** @type {Record<string, string>} */ ({}),
    setHeader: jest.fn((/** @type {string} */ k, /** @type {string} */ v) => {
      r.headers[k] = v;
    }),
    send: jest.fn((/** @type {string} */ body) => body),
  };
  r.status = jest.fn(() => r);
  return r;
};

describe("quote card", () => {
  it("wraps text to the width", () => {
    const lines = wrapLines("one two three four five six seven", 16, 80);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe("one two three four five six seven");
  });

  it("renders both layouts with theme colours, escaped", () => {
    const q = { text: "Less is <more>.", author: "A & B" };
    const vertical = renderQuoteCard(q, { theme: "navy_gold" });
    expect(vertical).toContain('width="300"');
    expect(vertical).toContain("fill: #ffd700");
    expect(vertical).toContain("Less is &#60;more&#62;.");
    expect(vertical).toContain("— A &#38; B");
    const horizontal = renderQuoteCard(q, { type: "horizontal" });
    expect(horizontal).toContain('width="600"');
  });

  it("shrinks long quotes to fit", () => {
    const long = { text: "word ".repeat(43).trim(), author: "X" };
    const svg = renderQuoteCard(long, {});
    const size = Number(/\.quote \{ font: 600 (\d+)px/.exec(svg)?.[1]);
    expect(size).toBeLessThan(17);
  });
});

describe("quote api", () => {
  const mock = new MockAdapter(axios);
  afterEach(() => {
    mock.reset();
    clearQuoteCache();
  });

  it("keeps short quotes only and caches the list", async () => {
    mock.onGet(SOURCE).reply(200, [
      { text: "x".repeat(300), author: "Long" },
      {
        text: "Simplicity is prerequisite for reliability.",
        author: "Dijkstra",
      },
      { author: "No text" },
    ]);
    expect((await fetchQuote(() => 0)).author).toBe("Dijkstra");
    await fetchQuote();
    expect(mock.history.get).toHaveLength(1);
  });

  it("takes the original service's colour names", async () => {
    mock.onGet(SOURCE).reply(200, [{ text: "Hello.", author: "Me" }]);
    const r = res();
    await quote(
      {
        query: {
          type: "vertical",
          backgroundColor: "1a1a1a",
          quoteColor: "e0fbfc",
          authorColor: "abcdef",
          symbolColor: "123456",
        },
      },
      r,
    );
    const svg = r.send.mock.calls[0][0];
    expect(svg).toContain('fill="#1a1a1a"');
    expect(svg).toContain("fill: #e0fbfc");
    expect(svg).toContain("fill: #abcdef");
    expect(svg).toContain("fill: #123456");
    expect(r.headers["Cache-Control"]).toContain("max-age=3600");
  });

  it("shows an error card when the list is down", async () => {
    mock.onGet(SOURCE).reply(503);
    const r = res();
    await quote({ query: {} }, r);
    expect(r.status).toHaveBeenCalledWith(500);
    expect(r.send.mock.calls[0][0]).toContain("Could not load a quote");
  });
});
