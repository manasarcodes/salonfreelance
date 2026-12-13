/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        alabaster: "#FAF8F5",
        surface: "#F3EFE8",
        espresso: "#1C1917",
        taupe: "#E6DFD5",
        bronze: "#9A7B56",
        muted: "#57534E",
      },
      fontFamily: {
        serif: ["PlayfairDisplay_500Medium", "serif"],
        sans: ["DMSans_400Regular", "sans-serif"],
      },
    },
  },
  plugins: [],
};
