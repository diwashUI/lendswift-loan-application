/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1F4E79',
          dark: '#163A5C',
          light: '#2E6DA4',
        },
        accent: {
          DEFAULT: '#27AE60',
          dark: '#1E8449',
          light: '#58D68D',
        },
        error: {
          DEFAULT: '#E74C3C',
          dark: '#C0392B',
          light: '#F1948A',
        },
        warning: {
          DEFAULT: '#F39C12',
          dark: '#D68910',
          light: '#F9C74F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
