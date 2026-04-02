/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          light: '#F0C040',
          DEFAULT: '#D4AF37',
          dark: '#8B6914',
        },
        royal: {
          light: '#1A1A1A',
          DEFAULT: '#0f0f0f',
          dark: '#070707',
        }
      },
      fontFamily: {
        sans: ['"Cormorant Garamond"', 'serif'],
        display: ['"Playfair Display"', 'serif'],
      },
      animation: {
        'spin-slow': 'spin 12s linear infinite',
        'fade-in': 'fadeIn 1s ease-out forwards',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        }
      }
    },
  },
  plugins: [],
}
