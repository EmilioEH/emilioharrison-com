/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        elevated: 'var(--bg-elevated)',
        surface: 'var(--bg-surface)',
        ink: 'var(--ink-body)',
        heading: 'var(--ink-heading)',
        muted: 'var(--ink-muted)',
        copper: 'var(--accent-copper)',
        sage: 'var(--accent-sage)',
        gold: 'var(--border-gold)',
      },
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['DM Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
