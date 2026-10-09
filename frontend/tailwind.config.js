import daisyui from 'daisyui';
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Premium Safety Command Center palette
        navy: {
          50: '#f0f4f8',
          100: '#e2e8f0',
          200: '#cbd5e1',
          300: '#94a3b8',
          400: '#64748b',
          500: '#475569',
          600: '#334159',
          700: '#1e293b',
          800: '#0f172a',
          900: '#020617',
          950: '#01030a',
        },
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eedd4',
          400: '#2dd4bf',
          500: '#14b8a4',
          600: '#0d9488',
          700: '#0d9488',
          800: '#0e746c',
          900: '#105e5a',
        },
        coral: {
          50: '#fff1f0',
          100: '#ffe4de',
          200: '#ffbfb7',
          300: '#ff9a80',
          400: '#fe7348',
          500: '#fe6b5a',
          600: '#e55b4a',
          700: '#cc4a3a',
          800: '#b33a2a',
          900: '#9a2a1a',
        },
        // Keep brand for legacy compatibility / accents
        brand: {
          50: '#eef7ff',
          100: '#d9ecff',
          200: '#bcdfff',
          300: '#8ecbff',
          400: '#59acff',
          500: '#338bff',
          600: '#1c6df5',
          700: '#1556e1',
          800: '#1846b6',
          900: '#1a3f8f',
        },
      },
      boxShadow: {
        'glass': '0 4px 32px 0 rgba(15, 23, 42, 0.12)',
        'glass-dark': '0 4px 32px 0 rgba(0, 0, 0, 0.30)',
        'premium-sm': '0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        'premium': '0 4px 6px 0 rgba(15, 23, 42, 0.08), 0 1px 3px 0 rgba(15, 23, 42, 0.06)',
        'premium-lg': '0 10px 15px 0 rgba(15, 23, 42, 0.10), 0 4px 6px 0 rgba(15, 23, 42, 0.06)',
        'coral-glow': '0 0 0 0 rgba(254, 107, 90, 0.40)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: ['light', 'dark'],
    darkTheme: 'dark',
  },
};
