# readme-cards

Cards for GitHub profile READMEs, all served from one Vercel deployment with
one set of GitHub tokens.

<p align="center">
  <img height="150" src="https://rushhiii-cards.vercel.app/api?username=rushhiii&show_icons=true&count_private=true&theme=navy_gold&hide_border=true&border_radius=10" alt="GitHub stats card in the navy_gold theme" />
  <img height="150" src="https://rushhiii-cards.vercel.app/api/streak?user=rushhiii&theme=navy_gold&hide_border=true&border_radius=10" alt="Streak card in the navy_gold theme" />
  <img height="150" src="https://rushhiii-cards.vercel.app/api/top-langs?username=rushhiii&layout=compact&theme=navy_gold&hide_border=true&border_radius=10&card_width=350" alt="Top languages card in the navy_gold theme" />
</p>

| Card | Path | Parameters |
|---|---|---|
| Stats | `/api` | [stats card](docs/stats-cards.md#github-stats-card) |
| Top languages | `/api/top-langs` | [top languages card](docs/stats-cards.md#top-languages-card) |
| Pinned repository | `/api/pin` | [extra pins](docs/stats-cards.md#github-extra-pins) |
| Gist | `/api/gist` | [gist pins](docs/stats-cards.md#github-gist-pins) |
| WakaTime | `/api/wakatime` | [stats-cards.md](docs/stats-cards.md) |
| Streak | `/api/streak` | [streak](#streak) |
| Contributions | `/api/contributors` | [contributions](#contributions) |

Each card also answers at a short path (`/stats`, `/streak`, `/contributors`
and so on). The home page previews every card for a username and gives its
markdown.

```md
![Stats](https://YOUR-DEPLOYMENT.vercel.app/api?username=octocat&show_icons=true)
![Streak](https://YOUR-DEPLOYMENT.vercel.app/api/streak?user=octocat&theme=dark)
![Contributions](https://YOUR-DEPLOYMENT.vercel.app/api/contributors?username=octocat&limit=5)
```

## House themes

Two themes made for this deployment work on every card, the streak card
included, next to all the upstream ones. Set them with `theme=`; colour
parameters still override them.

| Theme | Background | Titles | Text | Icons and rings |
|---|---|---|---|---|
| `rushhiii` | `1a1a1a` | `e0fbfc` | `e0fbfc` | `e0fbfc` |
| `navy_gold` | `1a1a2e` | `ffd700` | `ffffff` | `00bfff` |

`navy_gold` gives the streak card a gold flame and current-streak label and
lime side labels. Both live in [themes/custom.js](themes/custom.js).

```md
![Stats](https://YOUR-DEPLOYMENT.vercel.app/api?username=octocat&show_icons=true&theme=navy_gold&hide_border=true&border_radius=10)
```

## Deploy

1. Create a GitHub token at <https://github.com/settings/tokens> (classic). No
   scopes are needed for public data; add `repo` to count private
   contributions with `count_private=true`.
2. Import this repository in Vercel (framework preset: Other).
3. Add the environment variables below, then redeploy.

| Variable | Purpose |
|---|---|
| `PAT_1` | GitHub token. Add `PAT_2`, `PAT_3`… to spread the rate limit; a failing token falls through to the next. |
| `WHITELIST` | Optional. Comma-separated usernames allowed to use the deployment, e.g. `rushhiii,a-friend`. Leave unset to allow anyone. |
| `CACHE_SECONDS` | Optional. Overrides every card's cache time. |

Tokens expire. When every card shows "Every PAT_* token failed", make a new
token and replace `PAT_1`.

## Run locally

```sh
npm ci
echo "PAT_1=ghp_your_token" > .env
npm start            # http://localhost:9000
npm test
npm run lint
```

## Streak

`/api/streak?user=USERNAME` (`username=` also works). Same parameters as
[github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats):

- `theme`: any of its themes (`dark`, `radical`, `tokyonight`…), or a
  [house theme](#house-themes).
- Colours, as hex without `#` or CSS names: `background` (or a gradient
  `angle,color1,color2`), `border`, `stroke`, `ring`, `fire`,
  `currStreakNum`, `sideNums`, `currStreakLabel`, `sideLabels`, `dates`,
  `excludeDaysLabel`.
- `hide_border`, `border_radius`, `card_width`, `card_height`.
- `hide_total_contributions`, `hide_current_streak`, `hide_longest_streak`.
- `locale` (e.g. `de`, `ja`, `he`), `date_format` (PHP style, e.g. `j/n[/Y]`),
  `short_numbers`.
- `mode=weekly`, `exclude_days=Sat,Sun`, `starting_year`.
- `disable_animations=true`, `type=json` for the raw numbers.
- `cache_seconds`: 1800 to 86400, default 10800.

## Contributions

`/api/contributors?username=USERNAME`. Same parameters as
[github-repository-contribution-stats](https://github.com/HwangTaehyun/github-repository-contribution-stats):

- `limit`: how many repositories to show.
- `combine_all_yearly_contributions=true`: count commits from every year
  (includes your own repositories), instead of GitHub's recent list.
- `order_by`: `stars` (default) or `contributions`.
- `hide`: ranks to leave out, e.g. `B,B%2B`.
- `hide_contributor_rank=false`: also rank you among each repository's
  contributors.
- `theme`, `title_color`, `text_color`, `icon_color`, `bg_color`,
  `border_color`, `border_radius`, `hide_border`, `hide_title`,
  `custom_title`, `line_height`, `locale`, `disable_animations`.
- `cache_seconds`: 14400 to 172800, default 14400.

## Credits

- [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) by
  Anurag Hazra (MIT): the base, the stats, languages, pin, gist and WakaTime
  cards. See [LICENSE](LICENSE).
- [github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats)
  by Jonah Lawrence (MIT): the streak card, its themes and translations,
  ported from PHP.
- [github-repository-contribution-stats](https://github.com/HwangTaehyun/github-repository-contribution-stats)
  by Taehyun Hwang (ISC): the contributions card, ported from TypeScript.
