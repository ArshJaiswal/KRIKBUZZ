/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        score: ['"Barlow Condensed"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        kb: {
          bg: 'var(--kb-bg)',
          card: 'var(--kb-card)',
          cardAlt: 'var(--kb-card-alt)',
          border: 'var(--kb-border)',
          text: 'var(--kb-text)',
          muted: 'var(--kb-muted)',
          primary: 'var(--kb-primary)',
          primaryFg: 'var(--kb-primary-fg)',
          amber: 'var(--kb-amber)',
          amberFg: 'var(--kb-amber-fg)',
          wicket: 'var(--kb-wicket)',
          four: 'var(--kb-four)',
          six: 'var(--kb-six)',
        },
      },
    },
  },
  plugins: [],
};
