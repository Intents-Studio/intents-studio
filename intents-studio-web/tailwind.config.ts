import type { Config } from 'tailwindcss'

// Brand tokens ported from the desktop app (src/index.css / tailwind.config.js).
// This site is dark-first only — no light theme, so the values are the app's
// dark defaults, kept as CSS-var indirection only so opacity modifiers
// (e.g. brand-700/25) keep working. Manually synced; see
// docs/architecture/landing-page/TECH_DECISIONS.md#location in the main repo.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'rgb(var(--c-brand-500) / <alpha-value>)',
          50: 'rgb(var(--c-brand-50) / <alpha-value>)',
          100: 'rgb(var(--c-brand-100) / <alpha-value>)',
          200: 'rgb(var(--c-brand-200) / <alpha-value>)',
          300: 'rgb(var(--c-brand-300) / <alpha-value>)',
          400: 'rgb(var(--c-brand-400) / <alpha-value>)',
          500: 'rgb(var(--c-brand-500) / <alpha-value>)',
          600: 'rgb(var(--c-brand-600) / <alpha-value>)',
          700: 'rgb(var(--c-brand-700) / <alpha-value>)',
          800: 'rgb(var(--c-brand-800) / <alpha-value>)',
          900: 'rgb(var(--c-brand-900) / <alpha-value>)',
        },
        brand2: {
          DEFAULT: 'rgb(var(--c-brand2-500) / <alpha-value>)',
          400: 'rgb(var(--c-brand2-400) / <alpha-value>)',
          500: 'rgb(var(--c-brand2-500) / <alpha-value>)',
          600: 'rgb(var(--c-brand2-600) / <alpha-value>)',
          700: 'rgb(var(--c-brand2-700) / <alpha-value>)',
        },
        ink: {
          950: 'rgb(var(--c-ink-950) / <alpha-value>)',
          900: 'rgb(var(--c-ink-900) / <alpha-value>)',
          850: 'rgb(var(--c-ink-850) / <alpha-value>)',
          800: 'rgb(var(--c-ink-800) / <alpha-value>)',
          700: 'rgb(var(--c-ink-700) / <alpha-value>)',
          600: 'rgb(var(--c-ink-600) / <alpha-value>)',
          500: 'rgb(var(--c-ink-500) / <alpha-value>)',
          400: 'rgb(var(--c-ink-400) / <alpha-value>)',
          300: 'rgb(var(--c-ink-300) / <alpha-value>)',
          200: 'rgb(var(--c-ink-200) / <alpha-value>)',
          100: 'rgb(var(--c-ink-100) / <alpha-value>)',
          50: 'rgb(var(--c-ink-50) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SF Mono', 'JetBrains Mono', 'Cascadia Code', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glow: '0 8px 24px -12px rgba(124, 58, 237, .8)',
        'glow-blue': '0 8px 24px -12px rgba(59, 130, 246, .8)',
        'glow-lg': '0 30px 90px -30px rgba(124, 58, 237, .55)',
        panel: '0 30px 80px -30px rgba(0,0,0,.8)',
      },
      backgroundImage: {
        'brand-radial': 'radial-gradient(60% 60% at 50% 0%, rgba(168,85,247,.25), transparent 70%)',
        'brand-line': 'linear-gradient(90deg, rgb(var(--c-brand-500)), rgb(var(--c-brand2-500)))',
      },
      keyframes: {
        'pulse-soft': { '50%': { opacity: '0.55' } },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
