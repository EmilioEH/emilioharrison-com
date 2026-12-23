/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        'canvas-bar': 'var(--bg-canvas-bar)',
        elevated: 'var(--bg-elevated)',
        'elevated-card': 'var(--bg-elevated-card)',
        'elevated-soft': 'var(--bg-elevated-soft)',
        'elevated-subtle': 'var(--bg-elevated-subtle)',
        surface: 'var(--bg-surface)',
        callout: 'var(--bg-callout)',
        ink: 'var(--ink-body)',
        heading: 'var(--ink-heading)',
        muted: 'var(--ink-muted)',
        copper: 'var(--accent-copper)',
        'copper-tint': 'var(--bg-copper-tint)',
        'copper-soft': 'var(--border-copper-soft)',
        sage: 'var(--accent-sage)',
        'sage-tint': 'var(--bg-sage-tint)',
        'sage-soft': 'var(--border-sage-soft)',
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
