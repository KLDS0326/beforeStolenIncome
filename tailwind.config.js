/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0a192f',
          800: '#112240',
          700: '#233554',
        },
        neon: {
          green: '#64ffda',
          blue: '#00b4d8',
          purple: '#bd34fe',
        }
      }
    },
  },
  plugins: [],
}
