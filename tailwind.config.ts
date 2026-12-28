import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAFA',
        surface: '#FFFFFF',
        ink: '#111318',
        'ink-soft': '#2B2F3A',
        muted: '#5A6070',
        'muted-light': '#8B91A1',
        accent: {
          DEFAULT: '#6D4AFF',
          dark: '#5736E8',
          soft: '#EFEAFF',
          line: '#E0D8FF',
        },
        line: '#E6E7EF',
        'line-soft': '#EEEEF4',
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        serif: ['"Instrument Serif"', 'Georgia', 'Cambria', 'serif'],
        display: [
          '"Instrument Serif"',
          'Georgia',
          'Cambria',
          'serif',
        ],
        body: [
          'Inter',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 16px 40px -24px rgba(17, 19, 24, 0.22)',
        lg: '0 30px 70px -34px rgba(17, 19, 24, 0.32)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        float: 'float 6.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
