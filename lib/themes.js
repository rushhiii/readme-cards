const themes = {
  default: {
    bgColor: "#1a1a2e",
    titleColor: "#ffd700",
    iconColor: "#00bfff",
    textColor: "#ffffff",
    ringColor: "#00bfff",
    hideBorder: true,
    borderRadius: 10
  },
  // Add more themes here...
};

function getTheme(name) {
  return themes[name] || themes.default;
}

module.exports = { getTheme };