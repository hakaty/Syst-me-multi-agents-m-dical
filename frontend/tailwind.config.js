/** @type {import('tailwindcss').Config} */
export default {
  // Include index, all files under src (including HTML), and public
  content: [
    "./index.html",
    "./src/**/*.{html,js,ts,jsx,tsx}",
    "./public/**/*.html",
  ],
  theme: { extend: {} },
  plugins: [],
}