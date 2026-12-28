/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './contexts/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './pages/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Anek Latin"', '"Anek Tamil"', '"Anek Devanagari"', 'system-ui', 'sans-serif'],
        poppins: ['"Anek Latin"', '"Anek Tamil"', '"Anek Devanagari"', 'system-ui', 'sans-serif'],
        sans: ['"Anek Latin"', '"Anek Tamil"', '"Anek Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"Anek Latin"', '"Anek Tamil"', '"Anek Devanagari"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#5B2F98',
          hover: '#4A2480',
          soft: '#F0EBF8',
        },
        'stone-surface': '#F3EFF9',
        'sky-brand': '#1F6FAE',
        'amber-brand': '#B45309',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        marquee: 'marquee 30s linear infinite',
      },
    },
  },
  plugins: [],
};
