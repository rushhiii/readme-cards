const fetch = require('node-fetch');

function getThisYearRange() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const thisYearStart = `${year}-01-01T00:00:00Z`;
  const today = now.toISOString();
  return { thisYearStart, today };
}

// console.log(thisYearStart);

async function fetchCoreStats(username, token) {
  const { thisYearStart, today } = getThisYearRange();

  const query = `
    query {
      user(login: "${username}") {
        contributionsThisYear: contributionsCollection(from: "${thisYearStart}", to: "${today}") {
          totalCommitContributions
          totalRepositoriesWithContributedCommits
        }
        contributionsAllTime: contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        pullRequests(states: [OPEN, MERGED, CLOSED]) { totalCount }
        issues(states: [OPEN, CLOSED]) { totalCount }
        repositories(first: 100, isFork: false) {
          nodes {
            defaultBranchRef {
              target {
                ... on Commit {
                  history { totalCount }
                }
              }
            }
            stargazerCount
          }
        }
      }
    }
  `;

// // Get all days across all time
// const allDays = user.contributionsAllTime.contributionCalendar.weeks.flatMap(w => w.contributionDays);

// // First day with contribution
// const firstContributionDate = allDays.find(d => d.contributionCount > 0)?.date || null;

// // Last day with contribution (optional)
// const lastContributionDate = [...allDays].reverse().find(d => d.contributionCount > 0)?.date || null;


  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query })
  });

  const json = await response.json();
  const user = json.data.user;

  // Calculate stats
  const commitsThisYear = user.contributionsThisYear.totalCommitContributions;
  const totalContributions = user.contributionsAllTime.contributionCalendar.totalContributions;
  const totalPRs = user.pullRequests.totalCount;
  const totalIssues = user.issues.totalCount;
  const totalCommits = user.repositories.nodes.reduce((sum, repo) =>
    sum + (repo.defaultBranchRef?.target?.history?.totalCount || 0), 0);
  const stars = user.repositories.nodes.reduce((sum, repo) =>
    sum + (repo.stargazerCount || 0), 0);
  const contrib = user.contributionsThisYear.totalRepositoriesWithContributedCommits;

  // Streaks
  const allDays = user.contributionsAllTime.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  const todayStr = new Date().toISOString().split("T")[0];

//   const firstContributionDate = allDays.find(d => d.contributionCount > 0)?.date || null;


  let currentStreak = 0;
  for (let i = allDays.length - 1; i >= 0; i--) {
    const d = allDays[i];
    if (d.date === todayStr) continue;
    if (d.contributionCount > 0) currentStreak++;
    else break;
  }

  let longestStreak = 0, temp = 0;
  for (const d of allDays) {
    if (d.contributionCount > 0) {
      temp++;
      longestStreak = Math.max(temp, longestStreak);
    } else temp = 0;
  }

//   // Simple rank logic (customize as you wish)
//   let rank = 'E';
//   const score = totalCommits + totalPRs * 5 + stars * 2;
//   if (score > 5000) rank = 'A';
//   else if (score > 2000) rank = 'B';
//   else if (score > 500) rank = 'C';
//   else if (score > 100) rank = 'D';


    const allTimeStart = `2025-01-01T00:00:00Z`; // GitHub launch date


  const firstDayQuery = `
  query {
    user(login: "${username}") {
      contributionsThisYear: contributionsCollection {
        totalCommitContributions
        totalRepositoriesWithContributedCommits
      }
      contributionsAllTime: contributionsCollection(from: "${allTimeStart}", to: "${today}") { 
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

  const fresponse = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query: firstDayQuery })
  });

  const fjson = await fresponse.json();
  const fuser = fjson.data.user;

    const allDaysData = fuser.contributionsAllTime.contributionCalendar.weeks.flatMap(w => w.contributionDays);
    const firstContributionDate = allDaysData.find(d => d.contributionCount > 0)?.date || null;

  return {
    stars,
    commits: commitsThisYear,
    prs: totalPRs,
    issues: totalIssues,
    contrib,
    totalCommits,
    totalContributions,
    currentStreak,
    longestStreak,
    allDays,
    firstContributionDate
};
}

module.exports = { fetchCoreStats };