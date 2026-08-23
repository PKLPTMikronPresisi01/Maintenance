import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        mpi: {
          red: "#C41E2A",
          "red-dark": "#8F1420",
          "red-bright": "#DC2626",
          charcoal: "#F5F5F4",
          "charcoal-light": "#FFFFFF",
          panel: "#FFFFFF",
          steel: "#EFEFED",
          line: "#E2E2E0",
          amber: "#B45309",
          green: "#15803D",
          ash: "#6B6B67",
          paper: "#1C1C1E",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      backgroundImage: {
        "hazard-stripe":
          "repeating-linear-gradient(135deg, #E8A33D 0px, #E8A33D 14px, #1B1C1E 14px, #1B1C1E 28px)",
        "brushed-steel":
          "linear-gradient(180deg, #FFFFFF 0%, #FAFAF9 50%, #F2F2F0 100%)",
      },
      boxShadow: {
        led: "0 0 8px 2px currentColor",
        panel: "0 1px 2px rgba(20,20,20,0.04), 0 4px 12px rgba(20,20,20,0.05)",
      },
    },
  },
  plugins: [],
};
export default config;
