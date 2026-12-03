import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#07090f",
        panel: "#0d1117",
        panel2: "#11151d",
        border: "#1c2330",
        up: "#16c784",
        down: "#ea3943",
        accent: "#4f7cff",
        muted: "#8b93a7",
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
