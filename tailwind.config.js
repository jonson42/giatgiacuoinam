/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bungee"', '"Fredoka"', 'system-ui', 'sans-serif'],
        body: ['"Fredoka"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(0.2)', opacity: '0' }, '60%': { transform: 'scale(1.25)', opacity: '1' }, '100%': { transform: 'scale(1)' } },
        slidein: { '0%': { transform: 'translateX(60px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        wiggle: { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
      },
      animation: {
        pop: 'pop 0.5s cubic-bezier(.2,.9,.3,1.2) both',
        slidein: 'slidein 0.35s ease-out both',
        wiggle: 'wiggle 0.6s ease-in-out infinite',
        floaty: 'floaty 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
