/** @type {import('tailwindcss').Config} */
/*
 * VitoSynth v4 — "Plasma"
 * Background is venous oxblood; the primary accent is the straw colour of
 * blood plasma; insulin is cobalt; spikes are arterial red. Big numerals take
 * their cue from bedside patient monitors.
 */
export default {
  content: ["./index.html", "./*.tsx", "./components/**/*.tsx", "./services/**/*.ts"],
  theme: {
    extend: {
      colors: {
        background: "#12070C",
        surface: "rgba(255, 236, 220, 0.035)",
        primary: "#F2D98A", // plasma
        primaryDark: "#D9BB63",
        secondary: "#8FA2FF", // insulin
        accent: "#FF4D5E", // arterial
        muted: "#A8999F",
        vein: "#2A0F1A",
        // Warm the neutral greys so they sit on oxblood instead of fighting it.
        zinc: {
          50: "#FBF7F5", 100: "#F4EDEA", 200: "#E5DAD6", 300: "#CDBDB8", 400: "#A8999F",
          500: "#857479", 600: "#625257", 700: "#46363B", 800: "#2E2025", 900: "#1E1217", 950: "#140A0F",
        },
      },
      fontFamily: {
        sans: ['"Instrument Sans Variable"', '"Instrument Sans"', "system-ui", "sans-serif"],
        display: ['"Big Shoulders Variable"', '"Big Shoulders Display"', "Impact", "sans-serif"],
        mono: ['"Big Shoulders Variable"', "ui-monospace", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
      },
    },
  },
  plugins: [],
};
