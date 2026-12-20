/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#0b1630', 900: '#0f1f3d', 700: '#334566', 500: '#5b6b88', 300: '#a9b4c8', 100: '#e6eaf2' },
        brand: { 50: '#eff6ff', 100: '#dbeafe', 600: '#2563eb', 700: '#1d4ed8' },
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(15,31,61,0.05), 0 4px 14px rgba(15,31,61,0.06)' },
    },
  },
  plugins: [],
}
