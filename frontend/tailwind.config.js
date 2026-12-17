/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['selector', '[data-mode="dark"]'],
  theme: {
    extend: {
      colors: {
        brand: 'var(--primary)',
        'brand-dark': 'var(--secondary)',
        'brand-accent': 'var(--accent)',
        surface: 'var(--surface)',
        muted: 'var(--muted)',
      },
      fontFamily: {
        heading: ['var(--heading-font)', 'sans-serif'],
        body: ['var(--body-font)', 'sans-serif'],
        mono: ['var(--mono-font)', 'monospace'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
