/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dnd: {
          parchment: '#f5f1e4',
          ink: '#2d2b25',
          gold: '#c9a227',
          dark: '#1a1712',
          red: '#8b1f1f',
          green: '#2f6b3a',
          blue: '#2f5d8a',
        },
      },
      fontFamily: {
        serif: ['"Cinzel"', '"Times New Roman"', 'serif'],
        sans: ['"Trebuchet MS"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
