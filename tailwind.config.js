/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hv: {
          ink: '#262626',
          fill: '#F6F6F6',
          navy: '#1F3864',
          blue: '#2E5597',
          success: '#226646',
          warning: '#D9A030',
          danger: '#C04842',
        },
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
