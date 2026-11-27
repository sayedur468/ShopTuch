/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0B0C",
        charcoal: "#1C1C1E",
        stone: "#8A8A8E",
        bone: "#F6F5F2",
        line: "#E4E2DD",
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      letterSpacing: { luxe: "0.18em" },
    },
  },
  plugins: [],
};
