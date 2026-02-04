/** @type {import('tailwindcss').Config} */
module.exports = {
  // Honor both the default `.dark` and our existing `.dark-mode` toggle on <html>
  darkMode: ['class', 'html.dark-mode'],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Quicksand',
          'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI',
          'Roboto', 'Helvetica Neue', 'Arial', 'Noto Sans', 'sans-serif',
          'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji',
        ],
        handwriting: ['Dancing Script', 'cursive'],
      },
      keyframes: {
        aurora: {
          '0%, 100%': {
            backgroundPosition: '50% 50%, 50% 50%',
            backgroundSize: '300%, 200%'
          },
          '50%': {
            backgroundPosition: '60% 40%, 40% 60%',
            backgroundSize: '350%, 220%'
          }
        }
      },
      animation: {
        aurora: 'aurora 60s linear infinite'
      },
      colors: {
        primary: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
      },
    },
  },
  plugins: [],
};
