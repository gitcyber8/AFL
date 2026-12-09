/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#070b18', 900: '#0b1124', 800: '#111a33', 700: '#1a2546', 600: '#2a3763', 500: '#44527f' },
        volt: { 400: '#6aa2ff', 500: '#4d8dff', 600: '#2f6fe8' },
        iris: { 400: '#a58bff', 500: '#8b6cff', 600: '#6f4ee6' },
        mist: { 100: '#e8ecf8', 200: '#c7cfe6', 300: '#97a3c7', 400: '#7480a8' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
