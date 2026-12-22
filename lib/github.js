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

  // First, get the user's first contribution year
  const firstContributionQuery = `
    query {
      user(login: "${username}") {
        contributionsCollection {
          contributionCalendar {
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

  const firstResp = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query: firstContributionQuery })
  });
  const firstJson = await firstResp.json();
  if (!firstJson.data || !firstJson.data.user) {
    throw new Error('GitHub API did not return a user object. Possible reasons: bad token, invalid username, or rate limit.');
  }
  const user = firstJson.data.user;
  const prCount = user.pullRequests.totalCount;
  const issueCount = user.issues.totalCount;
  const repos = user.repositories.nodes;
  const stars = repos.reduce((sum, repo) => sum + (repo.stargazerCount || 0), 0);
  const totalCommits = repos.reduce((sum, repo) => sum + (repo.defaultBranchRef?.target?.history?.totalCount || 0), 0);

  // Find first contribution date
  const allFirstDays = user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  const firstContributionDate = allFirstDays.find(d => d.contributionCount > 0)?.date || null;
  const firstYear = firstContributionDate ? new Date(firstContributionDate).getUTCFullYear() : (new Date().getUTCFullYear());
  const currentYear = new Date().getUTCFullYear();

  // Fetch all years' contributions
  let allDays = [];
  let totalContributions = 0;
  for (let year = firstYear; year <= currentYear; year++) {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    const yearQuery = `
      query {
        user(login: "${username}") {
          contributionsCollection(from: "${from}", to: "${to}") {
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                }
              }
            }
            totalCommitContributions
            totalRepositoriesWithContributedCommits
          }
        }
      }
    `;
    const yearResp = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query: yearQuery })
    });
    const yearJson = await yearResp.json();
    if (yearJson.data && yearJson.data.user && yearJson.data.user.contributionsCollection) {
      const cal = yearJson.data.user.contributionsCollection.contributionCalendar;
      totalContributions += cal.totalContributions;
      allDays = allDays.concat(cal.weeks.flatMap(w => w.contributionDays));
      // For the current year, save commitsThisYear/contrib
      if (year === currentYear) {
        var commitsThisYear = yearJson.data.user.contributionsCollection.totalCommitContributions;
        var contrib = yearJson.data.user.contributionsCollection.totalRepositoriesWithContributedCommits;
      }
    }
  }

  // Calculate streaks
  const todayStr = new Date().toISOString().split("T")[0];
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

  return {
    stars,
    commits: commitsThisYear || 0,
    prs: prCount,
    issues: issueCount,
    contrib: contrib || 0,
    totalCommits,
    totalContributions,
    currentStreak,
    longestStreak,
    allDays,
    firstContributionDate
  };



  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query })
  });

  const json = await response.json();
  // Log the raw API response for debugging
  console.log('GitHub API raw response:', JSON.stringify(json, null, 2));

  if (!json.data || !json.data.user) {
    throw new Error('GitHub API did not return a user object. Possible reasons: bad token, invalid username, or rate limit.');
  }
  const user = json.data.user;

  if (!user.contributionsAllTime) {
    throw new Error('GitHub API did not return contributionsAllTime. Check token, username, or rate limits.');
  }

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

  // const firstContributionDate = allDays.find(d => d.contributionCount > 0)?.date || null;
 
  // const firstContributionDate = allDays.find(d => d.contributionCount > 0)?.date || null;
  // const firstControbutionDate = allDays.find(d => d.contributionCount > 0)?.date || null;
  // const firstConrtibutionDate = allDays.find(d => d.contributionCount > 0)?.date || null;
  // const fintsrCpmrotibustion = allDays.find(fh => d.conticbtionCount > 0)?.date || null;
  // const firstContributionssf = allDays.find(d => d.contributionCount > 0)?.date || null;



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


    // Use a safe all-time start date (GitHub launch year)
    const allTimeStart = `2008-01-01T00:00:00Z`;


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
  // Log the second API response for debugging
  console.log('Second API response:', JSON.stringify(fjson, null, 2));

  if (!fjson.data || !fjson.data.user) {
    throw new Error('Second GitHub API call did not return a user object. Possible reasons: bad token, invalid username, or rate limit.');
  }
  const fuser = fjson.data.user;

  if (!fuser.contributionsAllTime) {
    throw new Error('Second GitHub API call did not return contributionsAllTime. Check token, username, or rate limits.');
  }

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