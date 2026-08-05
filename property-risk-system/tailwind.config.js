/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#1B2430",
          light: "#2A3644",
          soft: "#3A4657",
        },
        paper: "#EEF0F3",
        card: "#FFFFFF",
        line: "#D8DCE2",
        brand: {
          DEFAULT: "#2C6E49",
          light: "#DCEFE3",
          dark: "#1E4E33",
        },
        risk: {
          low: "#2E7D32",
          lowSoft: "#E4F2E5",
          medium: "#B98A00",
          mediumSoft: "#FBF0D2",
          high: "#C1560E",
          highSoft: "#FBE4D3",
          critical: "#C81E3A",
          criticalSoft: "#FADCE1",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
