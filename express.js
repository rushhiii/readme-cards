// Local server mirroring the Vercel routes: `npm start`, then open http://localhost:9000.
import "dotenv/config";
import statsCard from "./api/index.js";
import repoCard from "./api/pin.js";
import langCard from "./api/top-langs.js";
import wakatimeCard from "./api/wakatime.js";
import gistCard from "./api/gist.js";
import streakCard from "./api/streak.js";
import contributorsCard from "./api/contributors.js";
import badge from "./api/badge.js";
import quoteCard from "./api/quote.js";
import terminalCard from "./api/terminal.js";
import express from "express";

const app = express();

// [path under /api, short alias (vercel.json rewrites), handler]
const routes = [
  ["/api", "/stats", statsCard],
  ["/api/pin", "/pin", repoCard],
  ["/api/top-langs", "/top-langs", langCard],
  ["/api/wakatime", "/wakatime", wakatimeCard],
  ["/api/gist", "/gist", gistCard],
  ["/api/streak", "/streak", streakCard],
  ["/api/contributors", "/contributors", contributorsCard],
  ["/api/badge", "/badge", badge],
  ["/api/quote", "/quote", quoteCard],
  ["/api/terminal", "/terminal", terminalCard],
];
for (const [path, alias, handler] of routes) {
  app.get([path, alias], handler);
}
app.use(express.static("public"));

const port = process.env.PORT || process.env.port || 9000;
app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${port}`);
});
