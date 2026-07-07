/** @type {import('tailwindcss').Config} */
export default {
  // Class-based, to match src/context/theme-provider.tsx (adds .light/.dark to <html>)
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand accent (purple → blue) — the app-wide identity.
        // Values live in CSS custom properties (src/index.css) as "R G B" triples so
        // Tailwind's opacity modifiers (e.g. brand-700/25) keep working, and so the
        // same utility class (e.g. text-brand-400) resolves to a legible value in
        // both the dark (default) and :root.light token sets.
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
        // Ink-blue neutrals — chosen ground, biased toward the accent (not pure grey).
        // Semantic role is fixed across themes (950 = most-recessed surface, 400 = most-
        // prominent foreground text); only the literal lightness flips per theme.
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
