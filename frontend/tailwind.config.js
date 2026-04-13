/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: { 50:'#f0fdf4', 100:'#dcfce7', 500:'#22c55e', 600:'#16a34a', 700:'#15803d', 900:'#14532d' },
        surface: '#0f1117',
        card: '#1a1d27',
        border: '#252836',
        muted: '#6b7280',
        stellar: '#7B61FF',
      },
      keyframes: {
        fadeUp: { from:{ opacity:0, transform:'translateY(12px)' }, to:{ opacity:1, transform:'translateY(0)' } },
        pulse2: { '0%,100%':{ opacity:1 }, '50%':{ opacity:.4 } },
        shimmer: { from:{ backgroundPosition:'-200px 0' }, to:{ backgroundPosition:'calc(200px + 100%) 0' } },
      },
      animation: {
        'fade-up': 'fadeUp 0.4s ease-out',
        'pulse-slow': 'pulse2 2s ease-in-out infinite',
        shimmer: 'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [],
};
