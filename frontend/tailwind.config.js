/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#0F3D8A',
          950: '#0A2558',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 61, 138, 0.06), 0 4px 16px -2px rgba(15, 61, 138, 0.06)',
        elevated: '0 10px 30px -6px rgba(15, 61, 138, 0.14)',
      },
    },
  },
  plugins: [],
};

