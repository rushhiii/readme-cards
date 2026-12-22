const { fetchCoreStats } = require('../lib/github');
const { getTheme } = require('../lib/themes');
const { renderCoreStatsCard } = require('../lib/renderCard');

module.exports = async (req, res) => {
  // Strict validation: username is required
  const username = req.query.username;
  if (!username || typeof username !== 'string' || username.trim() === '') {
    res.status(400).json({ error: 'Required parameter missing: username' });
    return;
  }
  const { theme = 'default', show_icons = 'true' } = req.query;
  const themeConfig = getTheme(theme);
  const data = await fetchCoreStats(username);
  const svg = renderCoreStatsCard(data, themeConfig, { showIcons: show_icons !== 'false' });
  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
};