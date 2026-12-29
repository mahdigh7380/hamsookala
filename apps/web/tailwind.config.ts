import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // رنگ اصلی برند (آبی ایندیگو حرفه‌ای)
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#4f5fe6',
          600: '#3a49d6',
          700: '#2c39b8',
          800: '#1f2c8f',
          900: '#16206b',
          950: '#0e1647',
        },
        // رنگ مکمل (نارنجی پرانرژی برای CTA و تاکید)
        accent: {
          50: '#fff4ec',
          100: '#ffe6d4',
          200: '#ffc9a8',
          300: '#ffa673',
          400: '#ff7e3d',
          500: '#ff5e12',
          600: '#f24806',
          700: '#c83806',
          800: '#9e2f0d',
          900: '#7f290e',
        },
        ink: '#0d1430',
        muted: '#5b6580',
      },
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', 'Tahoma', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,20,48,.04), 0 8px 24px rgba(13,20,48,.06)',
        'card-hover': '0 4px 10px rgba(13,20,48,.07), 0 18px 40px rgba(58,73,214,.12)',
        glow: '0 10px 30px rgba(255,94,18,.28)',
      },
      maxWidth: {
        '8xl': '88rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up .5s ease-out both',
        'slide-in': 'slide-in .4s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
