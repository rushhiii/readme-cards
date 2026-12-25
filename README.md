<div align="center">

<img src="public/favicon.svg" width="72" alt="" />

# readme-cards

Stats, streak, languages, pins, contributions, badges and quotes for a GitHub
profile README, all from one Vercel deployment.

<p>
  <a href="https://rushhiii-cards.vercel.app"><img src="https://img.shields.io/badge/live-rushhiii--cards-0e6470?style=for-the-badge&labelColor=1a1a1a&logo=vercel&logoColor=e0fbfc" alt="live: rushhiii--cards" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2b2b2b?style=for-the-badge&labelColor=1a1a1a" alt="license: MIT" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/node-%E2%89%A522-2b2b2b?style=for-the-badge&labelColor=1a1a1a&logo=nodedotjs&logoColor=e0fbfc" alt="node: at least 22" /></a>
  <a href="https://github.com/rushhiii/readme-cards/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/rushhiii/readme-cards/test.yml?branch=main&style=for-the-badge&label=tests&labelColor=1a1a1a&color=2b2b2b&logo=jest&logoColor=e0fbfc" alt="Test status on main" /></a>
</p>

<p>
  <a href="https://github.com/rushhiii?tab=repositories&sort=stargazers"><img src="https://rushhiii-cards.vercel.app/api/badge?username=rushhiii&type=stars&logo=star&labelColor=1a1a1a&color=2b2b2b&logoColor=e0fbfc" alt="Stars badge for rushhiii" /></a>
  <a href="https://github.com/rushhiii?tab=repositories"><img src="https://rushhiii-cards.vercel.app/api/badge?username=rushhiii&type=forks&logo=fork&labelColor=1a1a1a&color=2b2b2b&logoColor=e0fbfc" alt="Forks badge for rushhiii" /></a>
  <a href="https://github.com/rushhiii?tab=followers"><img src="https://rushhiii-cards.vercel.app/api/badge?username=rushhiii&type=followers&logo=people&labelColor=1a1a1a&color=2b2b2b&logoColor=e0fbfc" alt="Followers badge for rushhiii" /></a>
</p>

**[Open the builder](https://rushhiii-cards.vercel.app)** ·
[Cards](#cards) ·
[Quick start](#quick-start) ·
[Themes](#themes) ·
[Deploy your own](#deploy-your-own) ·
[Run locally](#run-locally)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/home-dark.png" />
  <img src=".github/assets/home-light.png" width="800" alt="The home page: a username and theme picker above a preview of the badges, stats, streak and languages as GitHub shows them" />
</picture>

</div>

## Cards

These are live, drawn by this deployment in the `rushhiii` theme. Click one
for its parameters.

<p align="center">
  <a href="docs/stats-cards.md#github-stats-card"><img height="160" src="https://rushhiii-cards.vercel.app/api?username=rushhiii&show_icons=true&count_private=true&theme=rushhiii&hide_border=true&border_radius=10" alt="Stats card: stars, commits, pull requests, issues and rank" /></a>
  <a href="docs/cards.md#streak"><img height="160" src="https://rushhiii-cards.vercel.app/api/streak?user=rushhiii&theme=rushhiii&hide_border=true&border_radius=10" alt="Streak card: total contributions, current and longest streak" /></a>
</p>
<p align="center">
  <a href="docs/stats-cards.md#top-languages-card"><img height="160" src="https://rushhiii-cards.vercel.app/api/top-langs?username=rushhiii&layout=compact&card_width=400&langs_count=8&theme=rushhiii&hide_border=true&border_radius=10" alt="Top languages card" /></a>
  <a href="docs/cards.md#contributions"><img height="160" src="https://rushhiii-cards.vercel.app/api/contributors?username=rushhiii&limit=5&combine_all_yearly_contributions=true&theme=rushhiii&hide_border=true&border_radius=10" alt="Contributions card: repositories contributed to, with ranks" /></a>
</p>
<p align="center">
  <a href="docs/stats-cards.md#github-extra-pins"><img height="130" src="https://rushhiii-cards.vercel.app/api/pin?username=rushhiii&repo=bashfolio&theme=rushhiii&hide_border=true&border_radius=10" alt="Pinned repository card for bashfolio" /></a>
  <a href="docs/stats-cards.md#github-extra-pins"><img height="130" src="https://rushhiii-cards.vercel.app/api/pin?username=rushhiii&repo=viora&theme=rushhiii&hide_border=true&border_radius=10" alt="Pinned repository card for viora" /></a>
</p>
<p align="center">
  <a href="docs/cards.md#quote"><img height="160" src="https://rushhiii-cards.vercel.app/api/quote?type=horizontal&theme=rushhiii&hide_border=true&border_radius=10" alt="A programming quote" /></a>
</p>

The terminal loops, and the names in it are real links:

<p align="center">
  <a href="https://rushhiii-cards.vercel.app/api/terminal?username=rushhiii&repos=Scriptable-iOSWidgets:scriptablehub,viora,klyvanta-docs,bashfolio&bio=Rushi,%20CS%20student%20at%20TMU,%20Toronto&site=rushhiii.vercel.app&theme=rushhiii&hide_border=true&border_radius=10&open="><img ismap src="https://rushhiii-cards.vercel.app/api/terminal?username=rushhiii&repos=Scriptable-iOSWidgets:scriptablehub,viora,klyvanta-docs,bashfolio&bio=Rushi,%20CS%20student%20at%20TMU,%20Toronto&site=rushhiii.vercel.app&theme=rushhiii&hide_border=true&border_radius=10" alt="A terminal typing whoami, ls ~/projects and cat live.txt" /></a>
</p>

| Card | Path | Short path | Parameters |
|---|---|---|---|
| Stats | `/api` | `/stats` | [Stats card](docs/stats-cards.md#github-stats-card) |
| Streak | `/api/streak` | `/streak` | [Streak](docs/cards.md#streak) |
| Top languages | `/api/top-langs` | `/top-langs` | [Top languages card](docs/stats-cards.md#top-languages-card) |
| Contributions | `/api/contributors` | `/contributors` | [Contributions](docs/cards.md#contributions) |
| Pinned repository | `/api/pin` | `/pin` | [Extra pins](docs/stats-cards.md#github-extra-pins) |
| Gist | `/api/gist` | `/gist` | [Gist pins](docs/stats-cards.md#github-gist-pins) |
| WakaTime | `/api/wakatime` | `/wakatime` | [WakaTime card](docs/stats-cards.md#wakatime-stats-card) |
| Terminal, with clickable projects | `/api/terminal` | `/terminal` | [Terminal](docs/cards.md#terminal) |
| Badges: views, stars, forks, followers | `/api/badge` | `/badge` | [Badges](docs/cards.md#badges) |
| Dev quote | `/api/quote` | `/quote` | [Quote](docs/cards.md#quote) |

## Quick start

1. Open [the builder](https://rushhiii-cards.vercel.app) and type a GitHub username.
2. Pick a theme and check it on GitHub's dark and light backgrounds.
3. Copy the whole README section, or click a card to copy just that one.

Or write the image links by hand, with your own deployment's address:

```md
![Stats](https://YOUR-DEPLOYMENT.vercel.app/api?username=octocat&show_icons=true)
![Streak](https://YOUR-DEPLOYMENT.vercel.app/api/streak?user=octocat&theme=dark)
![Contributions](https://YOUR-DEPLOYMENT.vercel.app/api/contributors?username=octocat&limit=5)
```

## Themes

Two themes made for this deployment work on every card. Set them with
`theme=`; colour parameters still override them.

| `theme=rushhiii` | `theme=navy_gold` |
|:---:|:---:|
| <img height="150" src="https://rushhiii-cards.vercel.app/api/streak?user=rushhiii&theme=rushhiii&hide_border=true&border_radius=10" alt="Streak card in the rushhiii theme" /> | <img height="150" src="https://rushhiii-cards.vercel.app/api/streak?user=rushhiii&theme=navy_gold&hide_border=true&border_radius=10" alt="Streak card in the navy_gold theme" /> |
| <img height="150" src="https://rushhiii-cards.vercel.app/api/top-langs?username=rushhiii&layout=compact&card_width=400&theme=rushhiii&hide_border=true&border_radius=10" alt="Top languages card in the rushhiii theme" /> | <img height="150" src="https://rushhiii-cards.vercel.app/api/top-langs?username=rushhiii&layout=compact&card_width=400&theme=navy_gold&hide_border=true&border_radius=10" alt="Top languages card in the navy_gold theme" /> |

| Theme | Background | Titles | Text | Icons and rings |
|---|---|---|---|---|
| `rushhiii` | `1a1a1a` | `e0fbfc` | `e0fbfc` | `e0fbfc` |
| `navy_gold` | `1a1a2e` | `ffd700` | `ffffff` | `00bfff` |

`navy_gold` gives the streak card a gold flame and lime side labels. Both
themes live in [themes/custom.js](themes/custom.js). The upstream themes work
too: see [the theme gallery](themes/README.md).

## Deploy your own

1. Create a GitHub token at <https://github.com/settings/tokens> (classic). No
   scopes are needed for public data; add `repo` to count private
   contributions with `count_private=true`.
2. Import this repository in Vercel (framework preset: Other).
3. Add the environment variables below, then redeploy.

| Variable | Purpose |
|---|---|
| `PAT_1` | GitHub token. Add `PAT_2`, `PAT_3`… to spread the rate limit; a failing token falls through to the next. |
| `OWNER` | Your GitHub username (comma-separated for several). Half of each GitHub rate limit is kept for these users; everyone else gets a "busy" card once the other half is used. Defaults to the owner of the repository Vercel deploys. |
| `WHITELIST` | Optional. Comma-separated usernames allowed to use the deployment, e.g. `rushhiii,a-friend`. Leave unset to allow anyone. |
| `GIST_WHITELIST` | Optional. The same, for gist IDs. |
| `EXCLUDE_REPO` | Optional. Comma-separated repositories to leave out of the stats, languages and contributions cards, by name only (`my-repo`, not `me/my-repo`). |
| `CACHE_SECONDS` | Optional. Overrides every card's cache time. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Only for the views badge. Set by connecting an Upstash Redis database (Storage tab in Vercel); `UPSTASH_REDIS_REST_URL` and `_TOKEN` also work. |

> [!NOTE]
> Tokens expire. When every card shows "Every PAT_* token failed", make a new
> token and replace `PAT_1`.

## Run locally

```sh
npm ci
echo "PAT_1=ghp_your_token" > .env
npm start            # http://localhost:9000
npm test
npm run lint
```

| Folder | What is in it |
|---|---|
| [`api/`](api) | One Vercel function per card |
| [`src/`](src) | Fetching from GitHub, drawing the SVGs, caching |
| [`themes/`](themes) | Upstream themes, plus the two in `custom.js` |
| [`public/`](public) | The home page |
| [`docs/`](docs) | Every card's parameters |
| [`tests/`](tests) | Jest tests |

## Credits

- [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) by
  Anurag Hazra (MIT): the base, the stats, languages, pin, gist and WakaTime
  cards. See [LICENSE](LICENSE).
- [github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats)
  by Jonah Lawrence (MIT): the streak card, its themes and translations,
  ported from PHP.
- [github-repository-contribution-stats](https://github.com/HwangTaehyun/github-repository-contribution-stats)
  by Taehyun Hwang (ISC): the contributions card, ported from TypeScript.
- [github-readme-quotes](https://github.com/PiyushSuthar/github-readme-quotes)
  by Piyush Suthar (MIT): the quote card's layouts and parameters. Quotes are
  read at runtime from
  [programming-quotes-api](https://github.com/mudroljub/programming-quotes-api),
  not copied here.
- The `repo` and `github` badge icons are
  [Octicons](https://github.com/primer/octicons) (MIT).
