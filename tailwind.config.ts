import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: 'rgb(var(--primary) / <alpha-value>)', dark: 'rgb(var(--primary-dark) / <alpha-value>)', soft: 'rgb(var(--primary-soft) / <alpha-value>)' },
        accent: 'rgb(var(--accent) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        night: 'rgb(var(--night) / <alpha-value>)',
      },
      fontFamily: { sans: ['var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'], display: ['var(--font-display)', 'var(--font-body)', 'ui-sans-serif', 'sans-serif'] },
      borderRadius: { theme: 'var(--radius)' },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'none' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: { 'fade-up': 'fade-up .7s ease both', float: 'float 6s ease-in-out infinite', marquee: 'marquee 30s linear infinite' },
    },
  },
  plugins: [],
};
export default config;
