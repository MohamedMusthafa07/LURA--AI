/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0E1B2E', 900: '#14263F', 800: '#1D3556', 700: '#2B4A75', 100: '#E4EAF2', 50: '#F2F5F9' },
        saffron: { 600: '#D9730D', 500: '#F28C28', 100: '#FDEBD3', 50: '#FEF5E8' },
        leaf: { 700: '#17673F', 600: '#1E7F4F', 100: '#DDF1E5', 50: '#EEF8F2' },
        paper: '#FAFAF7',
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', '"Noto Sans Tamil"', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
