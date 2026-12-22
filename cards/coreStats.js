// server.js
require('dotenv').config();
const express = require('express');
const router = express.Router();
// const fetch = (await import('node-fetch')).default;
const { fetchCoreStats } = require('../lib/github');
const { calculateRank } = require('../lib/renderCard'); // <-- add this

// Helper to format numbers with units
// function formatNumber(num) {
//     if (num >= 1e6) return (num / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
//     if (num >= 1e3) return (num / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
//     return num.toString();
// }

function formatNumber(num) {
  if (num < 1000) return num.toString();
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
}


router.get('/', async (req, res) => {
    // Strict validation: username is required
    const u = req.query.username;
    if (!u || typeof u !== 'string' || u.trim() === '') {
      res.status(400).json({ error: 'Required parameter missing: username' });
      return;
    }
    let theme = req.query.theme || 'default';

    // If theme=rex, override all style params
    let bgColor, titleColor, iconColor, textColor, ringColor, hideBorder, borderRadius;
    if (theme === 'rex') {
        bgColor = '#1a1a2e';
        titleColor = '#ffd700';
        iconColor = '#00bfff';
        textColor = '#ffffff';
        ringColor = '#00bfff';
        hideBorder = true;
        borderRadius = 10;
    } else {
        bgColor = `#${(req.query.bg_color || '1a1a2e').replace('#', '')}`;
        titleColor = `#${(req.query.title_color || 'ffd700').replace('#', '')}`;
        iconColor = `#${(req.query.icon_color || '00bfff').replace('#', '')}`;
        textColor = `#${(req.query.text_color || 'ffffff').replace('#', '')}`;
        ringColor = `#${(req.query.ring_color || '00bfff').replace('#', '')}`;
        hideBorder = req.query.hide_border === 'true';
        borderRadius = req.query.border_radius || 10;
    }
    const rankIcon = req.query.rank_icon || '';

    // Fetch dynamic stats from GitHub GraphQL API
    let stats = { stars: 0, commits: 0, prs: 0, issues: 0, contrib: 0, rank: 'E' };
    if (u) {
        try {
            stats = await fetchCoreStats(u, process.env.GITHUB_TOKEN);
            // Calculate rank
            const rankResult = calculateRank({
                all_commits: stats.totalCommits,
                commits: stats.commits,
                prs: stats.prs,
                issues: stats.issues,
                reviews: 0,
                repos: 0,
                stars: stats.stars,
                followers: 0,
            });
            stats.rank = rankResult?.level || 'E';
        } catch (e) {
            console.error('Fetch error:', e);
        }
    }

    // Choose rank icon SVG or grade text
    let rankIconSVG = '';
    if (rankIcon === 'github') {
        rankIconSVG = `
    <svg x="-38" y="-30" height="66" width="66" aria-hidden="true" viewBox="0 0 16 16" version="1.1" data-view-component="true" data-testid="github-rank-icon">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/>
    </svg>
    `;
    } else {
        rankIconSVG = `
      <text x="-5" y="3" alignment-baseline="central" dominant-baseline="central" text-anchor="middle" data-testid="level-rank-icon">
        ${stats.rank}
      </text>
    `;
    }

    // Show icons logic
    const showIcons = req.query.show_icons !== 'false'; // default true

    // Format numbers for display
    const displayStats = {
        stars: formatNumber(stats.stars),
        commits: formatNumber(stats.commits),
        prs: formatNumber(stats.prs),
        issues: formatNumber(stats.issues),
        contrib: formatNumber(stats.contrib),
        rank: stats.rank
    };

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="467" height="195" viewBox="0 0 467 195" fill="none" role="img" aria-labelledby="descId">
<title id="titleId">${u}'s GitHub Stats, Rank: ${displayStats.rank}</title>
<desc id="descId">Total Stars Earned: ${displayStats.stars}, Total Commits in 2025 : ${displayStats.commits}, Total PRs: ${displayStats.prs}, Total Issues: ${displayStats.issues}, Contributed to (last year): ${displayStats.contrib}</desc>
<style>
        .header {
            font: 600 18px 'Segoe UI', Ubuntu, Sans-Serif;
            fill: ${titleColor};
            animation: fadeInAnimation 0.8s ease-in-out forwards;
        }

        @supports(-moz-appearance: auto) {

            /* Selector detects Firefox */
            .header {
                font-size: 15.5px;
            }
        }

        .stat {
            font: 600 14px 'Segoe UI', Ubuntu, "Helvetica Neue", Sans-Serif;
            fill: ${textColor};
        }

        @supports(-moz-appearance: auto) {

            /* Selector detects Firefox */
            .stat {
                font-size: 12px;
            }
        }

        .stagger {
            opacity: 0;
            animation: fadeInAnimation 0.3s ease-in-out forwards;
        }

        .rank-text {
            font: 800 24px 'Segoe UI', Ubuntu, Sans-Serif;
            fill: #ffffff;
            animation: scaleInAnimation 0.3s ease-in-out forwards;
        }

        .rank-percentile-header {
            font-size: 14px;
        }

        .rank-percentile-text {
            font-size: 16px;
        }

        .not_bold {
            font-weight: 400
        }

        .bold {
            font-weight: 700
        }

        .icon {
            fill: ${iconColor};
            display: block;
        }

        .rank-circle-rim {
            stroke: ${ringColor};
            fill: none;
            stroke-width: 6;
            opacity: 0.2;
        }

        .rank-circle {
            stroke: ${ringColor};
            stroke-dasharray: 250;
            fill: none;
            stroke-width: 6;
            stroke-linecap: round;
            opacity: 0.8;
            transform-origin: -10px 8px;
            transform: rotate(-90deg);
            animation: rankAnimation 1s forwards ease-in-out;
        }

        @keyframes rankAnimation {
            from {
                stroke-dashoffset: 251.32741228718345;
            }

            to {
                stroke-dashoffset: 141.60728391622507;
            }
        }




        /* Animations */
        @keyframes scaleInAnimation {
            from {
                transform: translate(-5px, 5px) scale(0);
            }

            to {
                transform: translate(-5px, 5px) scale(1);
            }
        }

        @keyframes fadeInAnimation {
            from {
                opacity: 0;
            }

            to {
                opacity: 1;
            }
        }

</style>
<rect xmlns="http://www.w3.org/2000/svg" data-testid="card-bg" x="0.5" y="0.5" rx="${borderRadius}" height="99%" stroke="#e4e2e2" width="466" fill="${bgColor}" stroke-opacity="${hideBorder ? 0 : 1}"/>
<g transform="translate(25,35)"><text class="header">${u}'s GitHub Stats</text></g>
<g transform="translate(0,55)">
  <g transform="translate(390.5,47.5)">
    <circle xmlns="http://www.w3.org/2000/svg" class="rank-circle-rim" cx="-10" cy="8" r="40"/>
    <circle xmlns="http://www.w3.org/2000/svg" class="rank-circle" cx="-10" cy="8" r="40"/>
    <g xmlns="http://www.w3.org/2000/svg" class="rank-text">
      ${rankIconSVG}
    </g>
  </g>
  ${
    [
      { iconPath: `M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25zm0 2.445L6.615 5.5a.75.75 0 01-.564.41l-3.097.45 2.24 2.184a.75.75 0 01.216.664l-.528 3.084 2.769-1.456a.75.75 0 01.698 0l2.77 1.456-.53-3.084a.75.75 0 01.216-.664l2.24-2.183-3.096-.45a.75.75 0 01-.564-.41L8 2.694v.001z`, label: 'Total Stars Earned:', v: displayStats.stars },
      { iconPath: `M1.643 3.143L.427 1.927A.25.25 0 000 2.104V5.75c0 .138.112.25.25.25h3.646a.25.25 0 00.177-.427L2.715 4.215a6.5 6.5 0 11-1.18 4.458.75.75 0 10-1.493.154 8.001 8.001 0 101.6-5.684zM7.75 4a.75.75 0 01.75.75v2.992l2.028.812a.75.75 0 01-.557 1.392l-2.5-1A.75.75 0 017 8.25v-3.5A.75.75 0 017.75 4z`, label: 'Total Commits (2025):', v: displayStats.commits },
      { iconPath: `M7.177 3.073L9.573.677A.25.25 0 0110 .854v4.792a.25.25 0 01-.427.177L7.177 3.427a.25.25 0 010-.354zM3.75 2.5a.75.75 0 100 1.5.75.75 0 000-1.5zm-2.25.75a2.25 2.25 0 113 2.122v5.256a2.251 2.251 0 11-1.5 0V5.372A2.25 2.25 0 011.5 3.25zM11 2.5h-1V4h1a1 1 0 011 1v5.628a2.251 2.251 0 101.5 0V5A2.5 2.5 0 0011 2.5zm1 10.25a.75.75 0 111.5 0 .75.75 0 01-1.5 0zM3.75 12a.75.75 0 100 1.5.75.75 0 000-1.5z`, label: 'Total PRs:', v: displayStats.prs },
      { iconPath: `M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm9 3a1 1 0 11-2 0 1 1 0 012 0zm-.25-6.25a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5z`, label: 'Total Issues:', v: displayStats.issues },
      { iconPath: `M2 2.5A2.5 2.5 0 014.5 0h8.75a.75.75 0 01.75.75v12.5a.75.75 0 01-.75.75h-2.5a.75.75 0 110-1.5h1.75v-2h-8a1 1 0 00-.714 1.7.75.75 0 01-1.072 1.05A2.495 2.495 0 012 11.5v-9zm10.5-1V9h-8c-.356 0-.694.074-1 .208V2.5a1 1 0 011-1h8zM5 12.25v3.25a.25.25 0 00.4.2l1.45-1.087a.25.25 0 01.3 0L8.6 15.7a.25.25 0 00.4-.2v-3.25a.25.25 0 00-.25-.25h-3.5a.25.25 0 00-.25.25z`, label: 'Contributed to (last year):', v: displayStats.contrib },
    ].map((item, i) => `
      <g transform="translate(0,${i * 25})">
        <g class="stagger" style="animation-delay:${450 + i * 150}ms" transform="translate(25,0)">
          ${showIcons ? `<svg class="icon" viewBox="0 0 16 16" width="16" height="16">
            <path fill-rule="evenodd" d="${item.iconPath}" />
          </svg>` : ''}
          <text class="stat bold" x="${showIcons ? 25 : 0}" y="12.5">${item.label}</text>
          <text class="stat bold" x="219.01" y="12.5">${item.v}</text>
        </g>
      </g>
    `).join('')}
</g>
</svg>
`;

    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svg);
});

module.exports = router;
