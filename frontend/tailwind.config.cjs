/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        apparent: "0px 1px 1px 0px #a7a7a7, 0px 1px 2px 1px #bfbfbf61"
      }
    },
  },
  plugins: [],
}
