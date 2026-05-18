/** @type {import('tailwindcss').Config} */
module.exports = {
  // Include all files that may contain NativeWind class names.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
}

