/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,ts,js}'],
  theme: {
    extend: {
      colors: {
        actor: {
          browser: '#3b82f6',
          server: '#10b981',
          auth: '#f59e0b',
        },
      },
    },
  },
  plugins: [],
}
