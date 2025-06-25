const { fetchCoreStats } = require('../lib/github');
const { getTheme } = require('../lib/themes');
const { renderCoreStatsCard } = require('../lib/renderCard');

module.exports = async (req, res) => {
  const { username, theme = 'default', show_icons = 'true' } = req.query;
  const themeConfig = getTheme(theme);
  const data = await fetchCoreStats(username);
  const svg = renderCoreStatsCard(data, themeConfig, { showIcons: show_icons !== 'false' });
  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
};