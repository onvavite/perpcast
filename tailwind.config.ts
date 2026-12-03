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
        text: "#f2f4f8",
        "text-dim": "#c3c9d6",
        warn: "#f5a524",
        "warn-soft": "rgba(245,165,36,.12)",
        "accent-soft": "rgba(79,124,255,.12)",
        "sol-purple": "#9945ff",
        "sol-green": "#14f195",
      },
      fontFamily: {
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        "card-accent": "0 0 0 1px #4f7cff, 0 8px 32px rgba(79,124,255,.12)",
        glow: "0 0 24px rgba(79,124,255,.25)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: ".45", transform: "scale(.8)" },
        },
      },
      animation: {
        "fade-up": "fade-up 300ms ease-out both",
        shimmer: "shimmer 1.4s infinite linear",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
