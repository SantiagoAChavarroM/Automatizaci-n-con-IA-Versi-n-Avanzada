/** @type {import('tailwindcss').Config} */
export default {
  // Array directory paths configuration to scan for core Tailwind structural styling utility classes
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Structural layout objects mapping to append custom styling extensions
    extend: {},
  },
  plugins: [],
}