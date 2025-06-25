const { fetchCoreStats } = require('../lib/github');

module.exports = async (req, res) => {
  const username = req.query.username;
  const token = process.env.GITHUB_TOKEN;
  const stats = await fetchCoreStats(username, token);

  res.json(stats);
};