/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand accent (purple → blue) — the app-wide identity
        brand: {
          DEFAULT: '#a855f7',
          50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe',
          400: '#c084fc', 500: '#a855f7', 600: '#9333ea', 700: '#7c3aed',
          800: '#6b21a8', 900: '#581c87',
        },
        brand2: {
          DEFAULT: '#3b82f6',
          400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
        },
        // Ink-blue neutrals — chosen ground, biased toward the accent (not pure grey)
        ink: {
          950: '#08090d', 900: '#0f1218', 850: '#141821', 800: '#1a1f2b',
          700: '#242a37', 600: '#333c4d', 500: '#626b7d', 400: '#9aa3b4',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SF Mono', 'JetBrains Mono', 'Cascadia Code', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glow: '0 8px 24px -12px rgba(124, 58, 237, .8)',
        'glow-blue': '0 8px 24px -12px rgba(59, 130, 246, .8)',
        panel: '0 30px 80px -30px rgba(0,0,0,.8)',
      },
      keyframes: {
        'pulse-soft': { '50%': { opacity: '0.55' } },
      },
      animation: {
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
