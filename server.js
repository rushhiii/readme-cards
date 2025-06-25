require('dotenv').config();
const express = require('express');
const app = express();
const fetch = require('node-fetch');

app.get("/stats/:username", async (req, res) => {
  const username = req.params.username;

  const query = `
    query {
      user(login: "${username}") {
        repositories(first: 100, privacy: PUBLIC, isFork: false) {
          totalCount
        }
        followers {
          totalCount
        }
        contributionsCollection {
          contributionCalendar {
            totalContributions
          }
        }
      }
    }
  `;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ query })
  });

  const json = await response.json();
  res.json(json);
});

const coreStatsRoute = require('./cards/coreStats');
app.use('/api', coreStatsRoute);

const streakRoute = require('./cards/streak');
app.use('/streak', streakRoute);

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
