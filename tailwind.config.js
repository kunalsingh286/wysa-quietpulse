/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF9F6',
        surface: '#FFFFFF',
        subtle: '#F3F1EC',
        ink: {
          DEFAULT: '#1B2426',
          muted: '#526063',
          soft: '#7A878A',
        },
        sage: {
          50: '#EEF6F4',
          100: '#D9ECE8',
          200: '#B5DAD3',
          500: '#2A8077',
          600: '#1E6B64',
          700: '#17544F',
          800: '#12403C',
        },
        amberwarn: {
          50: '#FCF6E8',
          200: '#EDD8A3',
          700: '#8E6210',
        },
        coral: {
          50: '#FCF0EE',
          200: '#EBC2BB',
          600: '#B24333',
          700: '#8F3326',
        },
        line: '#E4E1DA',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(27,36,38,0.04), 0 4px 16px rgba(27,36,38,0.03)',
        phone: '0 22px 48px -12px rgba(20, 30, 32, 0.22), 0 0 0 1px rgba(20, 30, 32, 0.08)',
      },
    },
  },
  plugins: [],
};
