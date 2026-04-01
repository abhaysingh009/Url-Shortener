import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#fdf8f2",
          100: "#f8ecdd",
          200: "#efd9bb",
          300: "#e5bf90",
          700: "#935c25",
          900: "#3f2610"
        },
        tide: {
          400: "#1ba098",
          600: "#147a73",
          900: "#083a37"
        }
      }
    }
  },
  plugins: []
};

export default config;
