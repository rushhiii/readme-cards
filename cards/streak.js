const express = require('express');
const router = express.Router();
const { fetchCoreStats } = require('../lib/github');
const { getTheme } = require('../lib/themes');

function formatNumber(num) {
  return num.toLocaleString();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const options = { month: 'short', day: 'numeric', year: undefined };
  return d.toLocaleDateString('en-US', options);
}

function formatFullDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  return d.toLocaleDateString('en-US', options); // e.g., Aug 21, 2023
}

router.get('/', async (req, res) => {
  // Strict validation: username (user or username param) is required
  const username = req.query.user || req.query.username;
  if (!username || typeof username !== 'string' || username.trim() === '') {
    res.status(400).json({ error: 'Required parameter missing: username or user' });
    return;
  }
  const themeName = req.query.theme || 'default';
  const theme = getTheme(themeName);

  // Custom colors from query or theme
  const bgColor = `#${(req.query.background || theme.bgColor || '1a1a2e').replace('#', '')}`;
  const ringColor = `#${(req.query.ring || theme.ringColor || '00bfff').replace('#', '')}`;
  const fireColor = `#${(req.query.fire || '#ffd700').replace('#', '')}`;
  const currStreakLabel = `#${(req.query.currStreakLabel || '#ffd700').replace('#', '')}`;
  const currStreakNum = `#${(req.query.currStreakNum || '#ffffff').replace('#', '')}`;
  const sideNums = `#${(req.query.sideNums || '#ffffff').replace('#', '')}`;
  const datesColor = `#${(req.query.dates || '#ffffff').replace('#', '')}`;
  const hideBorder = req.query.hide_border === 'true' || theme.hideBorder;
  const borderRadius = theme.borderRadius || 4.5;

  let stats = {
    totalContributions: 0,
    currentStreak: 0,
    longestStreak: 0,
    currentStreakRange: '',
    longestStreakRange: '',
    totalRange: ''
  };

  if (username) {
    try {
      const data = await fetchCoreStats(username, process.env.GITHUB_TOKEN);

      // Calculate streak ranges from contribution days
      const allDays = data.allDays || [];
      let currStart = null, currEnd = null;
      let longStart = null, longEnd = null;
      let tempStreak = 0, tempStart = null, tempEnd = null;
      let maxStreak = 0, maxStart = null, maxEnd = null;
      // let firstContributionDay = data.firstContributionDate;


      // Find longest streak and its range
      for (let i = 0; i < allDays.length; i++) {
        const d = allDays[i];
        if (d.contributionCount > 0) {
          if (tempStreak === 0) tempStart = d.date;
          tempStreak++;
          tempEnd = d.date;
          if (tempStreak > maxStreak) {
            maxStreak = tempStreak;
            maxStart = tempStart;
            maxEnd = tempEnd;
          }
        } else {
          tempStreak = 0;
        }
      }

      // Find current streak and its range (from end)
      tempStreak = 0;
      let foundStreak = false;
      for (let i = allDays.length - 1; i >= 0; i--) {
        const d = allDays[i];
        if (d.contributionCount > 0) {
          if (!foundStreak) {
            currEnd = d.date;
            foundStreak = true;
          }
          tempStreak++;
          currStart = d.date;
        } else if (foundStreak) {
          break;
        }
      }

      // Find first and last non-zero contribution days for total range
      // const firstContributionDay = allDays.find(d => d.contributionCount > 0)?.date || null;
      // const lastContributionDay = allDays.slice().reverse().find(d => d.contributionCount > 0)?.date || null;

      // Total range
      const totalRange =
        data.firstContributionDate
          ? `${formatFullDate(data.firstContributionDate)} - Present`
          : '';

      stats = {
        totalContributions: data.totalContributions,
        currentStreak: data.currentStreak,
        longestStreak: data.longestStreak,
        currentStreakRange:
          currStart && currEnd
            ? `${formatDate(currStart)} - ${formatDate(currEnd)}`
            : '',
        longestStreakRange:
          maxStart && maxEnd
            ? `${formatDate(maxStart)} - ${formatDate(maxEnd)}`
            : '',
        totalRange,
      };
    } catch (e) {
      console.error('Fetch error:', e);
    }
  }

  const svg = `
<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink'
  style='isolation: isolate' viewBox='0 0 495 195' width='495px' height='195px' direction='ltr'>
  <style>
    @keyframes currstreak {
      0% { font-size: 3px; opacity: 0.2; }
      80% { font-size: 34px; opacity: 1; }
      100% { font-size: 28px; opacity: 1; }
    }
    @keyframes fadein {
      0% { opacity: 0; }
      100% { opacity: 1; }
    }
  </style>
  <defs>
    <clipPath id='outer_rectangle'>
      <rect width='495' height='195' rx='${borderRadius}'/>
    </clipPath>
    <mask id='mask_out_ring_behind_fire'>
      <rect width='495' height='195' fill='white'/>
      <ellipse id='mask-ellipse' cx='247.5' cy='32' rx='13' ry='18' fill='black'/>
    </mask>
  </defs>
  <g clip-path='url(#outer_rectangle)'>
    <g style='isolation: isolate'>
      <rect stroke='#000000' stroke-opacity='0' fill='${bgColor}' rx='${borderRadius}' x='0.5' y='0.5' width='494' height='194'/>
    </g>
    <g style='isolation: isolate'>
      <line x1='165' y1='28' x2='165' y2='170' vector-effect='non-scaling-stroke' stroke-width='1' stroke='#E4E2E2' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
      <line x1='330' y1='28' x2='330' y2='170' vector-effect='non-scaling-stroke' stroke-width='1' stroke='#E4E2E2' stroke-linejoin='miter' stroke-linecap='square' stroke-miterlimit='3'/>
    </g>
    <g style='isolation: isolate'>
      <!-- Total Contributions big number -->
      <g transform='translate(82.5, 48)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${sideNums}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.6s'>
          ${formatNumber(stats.totalContributions)}
        </text>
      </g>
      <!-- Total Contributions label -->
      <g transform='translate(82.5, 84)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='#ABD200' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.7s'>
          Total Contributions
        </text>
      </g>
      <!-- Total Contributions range -->
      <g transform='translate(82.5, 114)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${datesColor}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.8s'>
          ${stats.totalRange}
        </text>
      </g>
    </g>
    <g style='isolation: isolate'>
      <!-- Current Streak label -->
      <g transform='translate(247.5, 108)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${currStreakLabel}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
          Current Streak
        </text>
      </g>
      <!-- Current Streak range -->
      <g transform='translate(247.5, 145)'>
        <text x='0' y='21' stroke-width='0' text-anchor='middle' fill='${datesColor}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 0.9s'>
          ${stats.currentStreakRange}
        </text>
      </g>
      <!-- Ring around number -->
      <g mask='url(#mask_out_ring_behind_fire)'>
        <circle cx='247.5' cy='71' r='40' fill='none' stroke='${ringColor}' stroke-width='5' style='opacity: 0; animation: fadein 0.5s linear forwards 0.4s'></circle>
      </g>
      <!-- Fire icon -->
      <g transform='translate(247.5, 19.5)' stroke-opacity='0' style='opacity: 0; animation: fadein 0.5s linear forwards 0.6s'>
        <path d='M -12 -0.5 L 15 -0.5 L 15 23.5 L -12 23.5 L -12 -0.5 Z' fill='none'/>
        <path d='M 1.5 0.67 C 1.5 0.67 2.24 3.32 2.24 5.47 C 2.24 7.53 0.89 9.2 -1.17 9.2 C -3.23 9.2 -4.79 7.53 -4.79 5.47 L -4.76 5.11 C -6.78 7.51 -8 10.62 -8 13.99 C -8 18.41 -4.42 22 0 22 C 4.42 22 8 18.41 8 13.99 C 8 8.6 5.41 3.79 1.5 0.67 Z M -0.29 19 C -2.07 19 -3.51 17.6 -3.51 15.86 C -3.51 14.24 -2.46 13.1 -0.7 12.74 C 1.07 12.38 2.9 11.53 3.92 10.16 C 4.31 11.45 4.51 12.81 4.51 14.2 C 4.51 16.85 2.36 19 -0.29 19 Z' fill='${fireColor}' stroke-opacity='0'/>
      </g>
      <!-- Current Streak big number -->
      <g transform='translate(247.5, 48)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${currStreakNum}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='animation: currstreak 0.6s linear forwards'>
          ${formatNumber(stats.currentStreak)}
        </text>
      </g>
    </g>
    <g style='isolation: isolate'>
      <!-- Longest Streak big number -->
      <g transform='translate(412.5, 48)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${sideNums}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='700' font-size='28px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.2s'>
          ${formatNumber(stats.longestStreak)}
        </text>
      </g>
      <!-- Longest Streak label -->
      <g transform='translate(412.5, 84)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='#ABD200' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='14px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.3s'>
          Longest Streak
        </text>
      </g>
      <!-- Longest Streak range -->
      <g transform='translate(412.5, 114)'>
        <text x='0' y='32' stroke-width='0' text-anchor='middle' fill='${datesColor}' stroke='none' font-family='"Segoe UI", Ubuntu, sans-serif' font-weight='400' font-size='12px' font-style='normal' style='opacity: 0; animation: fadein 0.5s linear forwards 1.4s'>
          ${stats.longestStreakRange}
        </text>
      </g>
    </g>
  </g>
</svg>
  `;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
});

module.exports = router;