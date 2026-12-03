/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ide: {
          bg: '#0b0c10',
          panel: '#111218',
          subpanel: '#161822',
          card: '#1c1e2d',
          border: '#2a2d3d',
          borderLight: '#3b3f54',
          accent: '#7c3aed',
          accentHover: '#6d28d9',
          pink: '#ec4899',
          cyan: '#06b6d4',
          green: '#10b981',
          textMuted: '#94a3b8'
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif']
      },
      fontSize: {
        xs: ['0.8rem', { lineHeight: '1.5rem' }]
      }
    },
  },
  plugins: [],
}
