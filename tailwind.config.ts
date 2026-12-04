import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        carbon: { DEFAULT: "#171310", 2: "#211b17", 3: "#2c2520" },
        hueso: { DEFAULT: "#F2ECE2", 2: "#E8DFD1", 3: "#D9CDBB" },
        brasa: { DEFAULT: "#B5532E", 2: "#9A4324", soft: "#D9794F" },
        salvia: "#8E9479",
        tostado: "#C9A27A",
        tinta: "#6F655B",
      },
      fontFamily: {
        display: ['"Fraunces Variable"', "Georgia", "serif"],
        sans: ['"Manrope Variable"', "system-ui", "sans-serif"],
      },
      letterSpacing: { mega: "0.32em" },
      transitionTimingFunction: { suave: "cubic-bezier(.22,.8,.24,1)" },
    },
  },
  plugins: [],
} satisfies Config;
