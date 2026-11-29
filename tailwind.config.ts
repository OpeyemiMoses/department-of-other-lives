import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dool: {
          obsidian: "#100E0C",
          mahogany: "#241A15",
          walnut: "#1A130F",
          paper: "#E6D7BB",
          paperDark: "#D3BE99",
          paperEdge: "#C5AD82",
          burgundy: "#792B29",
          crimson: "#9E2A2B",
          gold: "#B28A55",
          amber: "#D6A568",
          muted: "#8D877C",
          ink: "#1E1712",
          inkFaded: "#4A3E33",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        typewriter: ["var(--font-typewriter)", "Courier New", "monospace"],
      },
      boxShadow: {
        desk: "0 30px 90px rgba(0, 0, 0, 0.85), 0 8px 24px rgba(0, 0, 0, 0.65)",
        book: "0 28px 64px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(178, 138, 85, 0.16), inset 0 1px 0 rgba(214, 165, 104, 0.2)",
        lamp: "0 0 120px rgba(214, 165, 104, 0.18)",
        paper: "0 18px 50px rgba(0, 0, 0, 0.72), inset 0 0 60px rgba(139, 98, 52, 0.16)",
      },
      backgroundImage: {
        "desk-glow":
          "radial-gradient(ellipse 68% 58% at 50% 42%, rgba(214, 165, 104, 0.15) 0%, rgba(36, 26, 21, 0.45) 45%, rgba(16, 14, 12, 0.98) 85%)",
        "paper-grain":
          "radial-gradient(circle at 20% 20%, rgba(255, 248, 232, 0.35), transparent 55%), radial-gradient(circle at 80% 85%, rgba(120, 82, 38, 0.18), transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
