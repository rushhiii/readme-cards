// @ts-check
// Programming quotes from mudroljub/programming-quotes-api, the list
// PiyushSuthar/github-readme-quotes draws from. It is read at runtime, not
// copied here, and kept in memory for a day per function instance.

import axios from "axios";

const SOURCE =
  "https://raw.githubusercontent.com/mudroljub/programming-quotes-api/master/data/quotes.json";
const TTL = 24 * 60 * 60 * 1000;
/** Longer quotes don't fit the card; the original service used the same cut. */
const MAX_LENGTH = 220;

/** @typedef {{ text: string, author: string }} Quote */

/** @type {{ at: number, quotes: Quote[] } | null} */
let cache = null;

/**
 * @returns {Promise<Quote[]>} Quotes short enough for the card.
 */
const loadQuotes = async () => {
  if (cache && Date.now() - cache.at < TTL) {
    return cache.quotes;
  }
  const res = await axios.get(SOURCE, { timeout: 5000 });
  if (!Array.isArray(res.data)) {
    throw new Error("Quote list is not an array");
  }
  const quotes = res.data
    .filter(
      (q) =>
        q &&
        typeof q.text === "string" &&
        typeof q.author === "string" &&
        q.text.trim().length > 0 &&
        q.text.length <= MAX_LENGTH,
    )
    .map((q) => ({ text: q.text.trim(), author: q.author.trim() }));
  if (!quotes.length) {
    throw new Error("No quotes found");
  }
  cache = { at: Date.now(), quotes };
  return quotes;
};

/**
 * A random quote.
 *
 * @param {() => number} [random] Random number source, for tests.
 * @returns {Promise<Quote>} Quote.
 */
const fetchQuote = async (random = Math.random) => {
  const quotes = await loadQuotes();
  return quotes[Math.floor(random() * quotes.length)];
};

/** Forget the cached list, for tests. */
const clearQuoteCache = () => {
  cache = null;
};

export { fetchQuote, clearQuoteCache, MAX_LENGTH };
