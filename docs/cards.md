# Streak, contributions, terminal, badges and quote

Parameters for the cards added to this deployment. The stats, languages, pin,
gist and WakaTime cards are in [stats-cards.md](stats-cards.md).

- [Streak](#streak)
- [Contributions](#contributions)
- [Terminal](#terminal)
- [Badges](#badges)
- [Quote](#quote)

## Streak

![Streak card](https://rushhiii-cards.vercel.app/api/streak?user=rushhiii&theme=rushhiii&hide_border=true&border_radius=10)

`/api/streak?user=USERNAME` (`username=` also works). Same parameters as
[github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats):

- `theme`: any of its themes (`dark`, `radical`, `tokyonight`…), or a
  [house theme](../README.md#themes).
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

![Contributions card](https://rushhiii-cards.vercel.app/api/contributors?username=rushhiii&limit=5&combine_all_yearly_contributions=true&theme=rushhiii&hide_border=true&border_radius=10)

`/api/contributors?username=USERNAME`. Same parameters as
[github-repository-contribution-stats](https://github.com/HwangTaehyun/github-repository-contribution-stats):

Private repositories never appear, and neither do those named in the
`EXCLUDE_REPO` [environment variable](../README.md#deploy-your-own).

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

## Terminal

![Terminal card](https://rushhiii-cards.vercel.app/api/terminal?username=rushhiii&repos=Scriptable-iOSWidgets:scriptablehub,viora,klyvanta-docs,bashfolio&bio=Rushi,%20CS%20student%20at%20TMU,%20Toronto&site=rushhiii.vercel.app&theme=rushhiii&hide_border=true&border_radius=10)

`/api/terminal?username=USERNAME` types `whoami`, `ls ~/projects` and
`cat live.txt`, waits ten seconds, runs `clear` and starts again.

- `repos`: up to six of your repositories, comma-separated. `name:label`
  prints another name. Without it, your pinned repositories, or the most
  starred. Two columns when the names fit, one when they do not.
- `bio` and `site`: replace the bio and website from your GitHub profile.
  `site=` with nothing after it leaves out `cat live.txt`.
- `open`: turns the address into the link, see below.
- `theme`, `text_color`, `bg_color`, `border_color`, `border_radius`,
  `hide_border`; `icon_color` is the prompt and `title_color` the links.
- `disable_animations=true`. Readers who ask for reduced motion always get
  the finished screen.
- `cache_seconds`: 14400 to 864000, default 86400.

### Links that work

GitHub shows SVGs as images, so a link inside one can't be clicked. Put the
card in a link to itself instead, with `&open=` at the very end, and add
`ismap` to the image. The browser then sends where you clicked, and the
deployment forwards you to that project or to your site:

```html
<a href="https://YOUR-DEPLOYMENT.vercel.app/api/terminal?username=octocat&repos=Hello-World,Spoon-Knife&site=github.blog&theme=rushhiii&hide_border=true&border_radius=10&open="><img ismap src="https://YOUR-DEPLOYMENT.vercel.app/api/terminal?username=octocat&repos=Hello-World,Spoon-Knife&site=github.blog&theme=rushhiii&hide_border=true&border_radius=10" alt="octocat in a terminal" /></a>
```

Keep both addresses the same apart from `open=`, and don't resize the image,
or clicks land on the wrong name. Anywhere else on the card, and from the
keyboard, the link opens your GitHub profile. The site link always goes to the
website on your GitHub profile, whatever `site=` prints. Add `align="right"`
to put the terminal beside your text.

## Badges

![Stars badge](https://rushhiii-cards.vercel.app/api/badge?username=rushhiii&type=stars&labelColor=e0fbfc&logoColor=000000)

`/api/badge?username=USERNAME&type=TYPE`, drawn like shields.io's
`for-the-badge` style.

- `type`: `views`, `stars` (across your public repositories, forks
  included), `forks` or `followers`.
- `label`: text on the left; defaults to the type's name.
- `labelColor`, `color` (the count's side), `logoColor`: hex without `#`,
  shields names (`gray`, `blue`…) or CSS names. Text turns dark on light
  colours.
- `logo`: `star`, `fork`, `people`, `person-add`, `eye`, `repo`, `github` or
  `none`. Each type has its own default.
- `abbreviated=true`: `4.6K` instead of `4,644`.
- `cache_seconds`: 1800 to 86400, default 14400. The views badge is never
  cached, since each load is a view.

The views badge needs Redis (see
[Deploy your own](../README.md#deploy-your-own)). Each request counts one
view; `count=false` shows the total without counting, which the home page
uses for its preview. The first count for a username imports the total
komarev.com already shows, so moving a badge here keeps its history.

## Quote

![Quote card](https://rushhiii-cards.vercel.app/api/quote?type=horizontal&theme=rushhiii&hide_border=true&border_radius=10)

`/api/quote` gives a random programming quote, a new one each hour by
default.

- `type`: `vertical` (300×300, default) or `horizontal` (600×200).
- `theme` and the usual colours: the quote takes `title_color`, the author
  `text_color`, the quote marks `icon_color`. The original service's names
  work too: `quoteColor`, `authorColor`, `symbolColor`, `backgroundColor`,
  `borderColor`.
- `hide_border`, `border_radius`, `disable_animations`.
- `cache_seconds`: 600 to 86400, default 3600.
