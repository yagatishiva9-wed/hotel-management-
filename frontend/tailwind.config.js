/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        sand: '#F2EDE4',
        navy: {
          DEFAULT: '#0F1E36',
          light: '#1B3154',
          dark: '#091324',
        },
        gold: {
          DEFAULT: '#C9A24D',
          light: '#E0C37C',
          dark: '#A58135',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(15, 30, 54, 0.08)',
        card: '0 4px 20px -4px rgba(15, 30, 54, 0.06)',
      },
    },
  },
  plugins: [],
};
