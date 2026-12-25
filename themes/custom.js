// @ts-check
// Themes made for this deployment. Each has two shapes: one for the
// github-readme-stats cards (stats, top-langs, pin, gist, wakatime,
// contributors) and one for the streak card, which names its colours
// differently. Streak looks names up with "_" turned into "-".

/** Cards: hex without "#". */
export const CUSTOM_THEMES = {
  // The profile README look: near-black with pale ice text.
  rushhiii: {
    title_color: "e0fbfc",
    icon_color: "e0fbfc",
    text_color: "e0fbfc",
    bg_color: "1a1a1a",
    ring_color: "e0fbfc",
    border_color: "2b2b2b",
  },
  // Navy with gold titles and cyan icons and rings.
  navy_gold: {
    title_color: "ffd700",
    icon_color: "00bfff",
    text_color: "ffffff",
    bg_color: "1a1a2e",
    ring_color: "00bfff",
    border_color: "2e2e4a",
  },
};

/** Streak card: hex with "#". */
export const CUSTOM_STREAK_THEMES = {
  rushhiii: {
    background: "#1A1A1A",
    border: "#2B2B2B",
    stroke: "#E0FBFC",
    ring: "#E0FBFC",
    fire: "#E0FBFC",
    currStreakNum: "#E0FBFC",
    sideNums: "#E0FBFC",
    currStreakLabel: "#E0FBFC",
    sideLabels: "#E0FBFC",
    dates: "#E0FBFC",
    excludeDaysLabel: "#E0FBFC",
  },
  "navy-gold": {
    background: "#1A1A2E",
    border: "#2E2E4A",
    stroke: "#E4E2E2",
    ring: "#00BFFF",
    fire: "#FFD700",
    currStreakNum: "#FFFFFF",
    sideNums: "#FFFFFF",
    currStreakLabel: "#FFD700",
    sideLabels: "#ABD200",
    dates: "#FFFFFF",
    excludeDaysLabel: "#FFFFFF",
  },
};

/** Terminal card: hex with "#". Other themes derive these from their own. */
export const CUSTOM_TERMINAL_THEMES = {
  // Bashfolio's prompt green and listing cyan.
  rushhiii: { prompt: "#9fffb3", link: "#8be9fd", output: "#aab6bd" },
  navy_gold: { prompt: "#abd200", link: "#00bfff", output: "#b9bccb" },
};
