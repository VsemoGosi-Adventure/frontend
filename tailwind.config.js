/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.js', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F5EF', ink: '#202A21', muted: '#526052', line: '#D8DFD2',
        lime: '#D2F65A', green: '#233C2E', soft: '#E8EFE1', pale: '#E8EFE1',
        warm: '#FAEBE8', rust: '#A32C25', map: '#DFE7D9',
      },
      fontFamily: {
        sans: ['GolosText_400Regular'], medium: ['GolosText_500Medium'],
        semibold: ['GolosText_600SemiBold'], bold: ['GolosText_700Bold'],
        extrabold: ['GolosText_800ExtraBold'],
      },
      borderRadius: { input: '14px', card: '16px' },
    },
  },
  plugins: [],
};
